#!/usr/bin/env python3
"""KolabKu "Raw clip -> short video" engine (ffmpeg only, no browser).

Steps:
  analyse(src, folder)        -> duration, size, motion per second, a contact sheet (sheet.jpg)
                                 with a time label on every tile, and a fallback plan.
  render(src, plan, meta, n, out) -> one vertical 720x1280 video of n seconds (15 or 30):
                                 hook at normal speed, steps sped up with an "xN speed" label,
                                 finish shot with an end card, brand watermark, big captions,
                                 and a beat made here (no outside music, nothing to license).

The plan (from the AI, edited by the seller):
  {"hook":   {"start":s,"end":s,"text":"..."},
   "steps":  [{"start":s,"end":s,"text":"...","keep":0-100,"on":true}],
   "finish": {"start":s,"end":s,"text":"..."}}
meta: {"product":"", "brand":"", "phone":"", "company":"", "watermark":"", "music":"beat|original|none"}

usage (test): rawcut.py analyse SRC FOLDER
              rawcut.py render SRC PLAN.json META.json SECONDS OUT.mp4
"""
import os, sys, json, math, struct, random, subprocess, textwrap, wave, array

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.environ.get("KK_FONT") or os.path.join(HERE, "fonts", "Anton-Regular.ttf")
W, H, FPS = 720, 1280, 30
NICE = [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16]
MAX_SPEED = 16
YELLOW = "0xFFE14D"


def run(cmd, timeout=600):
    r = subprocess.run(cmd, capture_output=True, timeout=timeout)
    if r.returncode != 0:
        raise RuntimeError("ffmpeg failed: " + r.stderr.decode("utf8", "replace")[-800:])
    return r


def probe(src):
    r = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
             "stream=width,height:stream_side_data=rotation:format=duration", "-of", "json", src], 60)
    j = json.loads(r.stdout)
    st = (j.get("streams") or [{}])[0]
    w, h = int(st.get("width") or 0), int(st.get("height") or 0)
    rot = 0
    for sd in st.get("side_data_list") or []:
        if "rotation" in sd:
            rot = abs(int(sd["rotation"])) % 180
    if rot == 90:
        w, h = h, w
    has_audio = bool(json.loads(run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "json", src], 60).stdout).get("streams"))
    return {"duration": float(j["format"]["duration"]), "w": w, "h": h, "audio": has_audio}


# ---------------------------------------------------------------- analyse
def motion(src, dur):
    """Mean frame difference per second (0..1), from tiny grey frames at 4 fps."""
    fw, fh, fps = 32, 56, 4
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-vf", f"fps={fps},scale={fw}:{fh},format=gray",
                          "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    n = fw * fh
    prev, diffs = None, []
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        if prev is not None:
            diffs.append(sum(abs(x - y) for x, y in zip(b, prev)) / (n * 255.0))
        prev = b
    p.wait()
    secs = max(1, int(math.ceil(dur)))
    out = [0.0] * secs
    for i, d in enumerate(diffs):
        out[min(secs - 1, int((i + 1) / fps))] = max(out[min(secs - 1, int((i + 1) / fps))], d)
    return [round(x, 4) for x in out]


def sheet(src, dur, path, tiles=36, cols=6):
    """One picture with `tiles` frames spread over the clip, each labelled with its second."""
    tiles = max(6, min(tiles, int(dur // 2) or 6))
    rows = int(math.ceil(tiles / cols))
    step = dur / tiles
    times = [round(step * (i + 0.5), 2) for i in range(tiles)]
    parts = []
    for i, t in enumerate(times):
        parts.append(["-ss", f"{t:.2f}", "-i", src])
    args = ["ffmpeg", "-v", "error", "-y"]
    for p in parts:
        args += p
    fc = []
    for i, t in enumerate(times):
        lbl = f"{int(round(t))}s"
        fc.append(f"[{i}:v]trim=end_frame=1,scale=180:320:force_original_aspect_ratio=decrease,"
                  f"pad=180:320:(ow-iw)/2:(oh-ih)/2,setsar=1,"
                  f"drawbox=x=0:y=0:w=78:h=30:color=black@0.7:t=fill,"
                  f"drawtext=fontfile='{FONT}':text='{lbl}':x=6:y=4:fontsize=22:fontcolor=white[t{i}]")
    pad = rows * cols - tiles
    ins = "".join(f"[t{i}]" for i in range(tiles))
    if pad:
        fc.append(f"color=c=black:s=180x320:d=1,trim=end_frame=1[blank]")
        fc.append("[blank]split=%d%s" % (pad, "".join(f"[b{i}]" for i in range(pad))) if pad > 1 else "[blank]null[b0]")
        ins += "".join(f"[b{i}]" for i in range(pad))
    layout = "|".join(f"{(k % cols) * 180}_{(k // cols) * 320}" for k in range(rows * cols))
    fc.append(f"{ins}xstack=inputs={rows * cols}:layout={layout}[o]")
    args += ["-filter_complex", ";".join(fc), "-map", "[o]", "-frames:v", "1", "-q:v", "4", path]
    run(args, 300)
    return times


def prepare(src, folder):
    """Big phone files (4K/1080p, HEVC) are slow to cut many times. Make one small working copy
    (short side 720 px, 30 fps) once; everything after uses it. Small clips are used as they are."""
    info = probe(src)
    if max(info["w"], info["h"]) <= 1400:
        return src
    out = os.path.join(folder, "work.mp4")
    vf = "scale=720:-2" if info["w"] <= info["h"] else "scale=-2:720"
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", src, "-vf", f"{vf},fps=30", "-c:v", "libx264", "-preset", "ultrafast",
           "-crf", "18", "-g", "30", "-pix_fmt", "yuv420p"]
    cmd += (["-c:a", "aac", "-b:a", "128k"] if info["audio"] else ["-an"]) + [out]
    run(cmd, 1800)
    return out


def work_src(folder, raw):
    w = os.path.join(folder, "work.mp4")
    return w if os.path.isfile(w) else raw


def analyse(src, folder):
    src = prepare(src, folder)
    info = probe(src)
    dur = info["duration"]
    info["motion"] = motion(src, dur)
    info["tiles"] = sheet(src, dur, os.path.join(folder, "sheet.jpg"))
    info["plan"] = fallback_plan(info)
    json.dump(info, open(os.path.join(folder, "analysis.json"), "w"))
    return info


# ---------------------------------------------------------------- fallback plan (no AI)
FALLBACK = {
    "hook": "Korang rasa susah ke nak buat ni?",
    "steps": ["Mula-mula, tengok ni...", "Lepas tu macam ni", "Senang je sebenarnya", "Sikit lagi...", "Kemas sikit", "Last step!"],
    "finish": "SIAP! Senang gila bro",
}


def fallback_plan(info):
    """Used when the AI is not reachable: cut the middle where the picture changes most."""
    dur, mot = info["duration"], info["motion"]
    hook = {"start": 0.0, "end": min(3.0, dur * 0.1), "text": FALLBACK["hook"]}
    fin_len = min(4.0, max(2.0, dur * 0.08))
    finish = {"start": max(0.0, dur - fin_len - 0.5), "end": max(0.5, dur - 0.5), "text": FALLBACK["finish"]}
    a, b = hook["end"], finish["start"]
    k = 4 if b - a > 40 else 3
    # split at the calmest seconds so each step is one stretch of work
    cuts = []
    seg = (b - a) / k
    for i in range(1, k):
        c = a + seg * i
        lo, hi = int(max(a + 2, c - seg * 0.3)), int(min(b - 2, c + seg * 0.3))
        if hi > lo:
            c = min(range(lo, hi + 1), key=lambda s: mot[min(s, len(mot) - 1)])
        cuts.append(float(c))
    edges = [a] + cuts + [b]
    steps = []
    for i in range(k):
        s0, s1 = edges[i], edges[i + 1]
        busy = sum(mot[int(s0):int(s1) + 1]) / max(1, int(s1) - int(s0) + 1)
        steps.append({"start": round(s0, 2), "end": round(s1, 2), "text": FALLBACK["steps"][i], "keep": int(min(100, 40 + busy * 600)), "on": True})
    return {"hook": hook, "steps": steps, "finish": finish, "source": "fallback"}


# ---------------------------------------------------------------- plan -> timeline
def clean_plan(plan, dur):
    def rng(x, txt_max=60):
        s0 = max(0.0, min(dur, float(x.get("start") or 0)))
        s1 = max(0.0, min(dur, float(x.get("end") or 0)))
        if s1 < s0:
            s0, s1 = s1, s0
        return {"start": round(s0, 2), "end": round(s1, 2), "text": str(x.get("text") or "").strip()[:txt_max],
                "keep": int(x.get("keep", 50) or 50), "on": x.get("on", True) is not False}
    p = {"hook": rng(plan.get("hook") or {}), "finish": rng(plan.get("finish") or {}),
         "steps": [rng(s) for s in (plan.get("steps") or [])[:8]]}
    p["steps"] = sorted([s for s in p["steps"] if s["on"] and s["end"] - s["start"] >= 0.8], key=lambda s: s["start"])
    if p["hook"]["end"] - p["hook"]["start"] < 0.8:
        p["hook"]["end"] = min(dur, p["hook"]["start"] + 3)
    if p["finish"]["end"] - p["finish"]["start"] < 0.8:
        p["finish"]["start"] = max(0, dur - 3.5)
        p["finish"]["end"] = dur
    return p


def snap(x):
    """Nearest 'nice' speed at or below x (never faster than needed), at least 1."""
    best = 1
    for n in NICE:
        if n <= x + 1e-6:
            best = n
    return best


def timeline(plan, dur, total):
    """Turn the plan into segments [{src_start, src_len, speed, out_len, text, kind}] that add up to `total` s."""
    p = clean_plan(plan, dur)
    short = total <= 20
    hook_len = min(p["hook"]["end"] - p["hook"]["start"], 2.6 if short else 3.0)
    fin_avail = p["finish"]["end"] - p["finish"]["start"]
    fin_len = min(fin_avail, 3.0 if short else 4.0)
    steps = p["steps"]
    maxn = 3 if short else 5
    if len(steps) > maxn:  # keep the most important, in time order
        keepset = sorted(steps, key=lambda s: -s["keep"])[:maxn]
        steps = [s for s in steps if s in keepset]
    room = total - hook_len - fin_len
    min_step = 2.0 if short else 2.5
    while steps and room < min_step * len(steps):
        steps.remove(min(steps, key=lambda s: s["keep"]))
    segs = [{"kind": "hook", "src_start": p["hook"]["start"], "src_len": hook_len, "speed": 1, "out_len": hook_len, "text": p["hook"]["text"]}]
    if steps:
        weights = [math.sqrt(s["end"] - s["start"]) for s in steps]
        wsum = sum(weights)
        for s, wt in zip(steps, weights):
            raw = s["end"] - s["start"]
            alloc = max(min_step, room * wt / wsum)
            sp = snap(raw / alloc) if raw / alloc >= 1.25 else 1
            sp = min(sp, MAX_SPEED)
            src_len = min(raw, alloc * sp)
            # long dull stretch even at max speed: keep the middle part
            src_start = s["start"] + max(0.0, (raw - src_len) / 2) if raw > alloc * sp else s["start"]
            segs.append({"kind": "step", "src_start": round(src_start, 3), "src_len": src_len, "speed": sp,
                         "out_len": src_len / sp, "text": s["text"], "s_end": s["end"], "s_start": s["start"]})
    segs.append({"kind": "finish", "src_start": p["finish"]["start"], "src_len": fin_len, "speed": 1, "out_len": fin_len, "text": p["finish"]["text"]})
    # make the parts add up to exactly `total`
    diff = total - sum(x["out_len"] for x in segs)
    st = [x for x in segs if x["kind"] == "step"]
    for x in st:  # grow steps first (more of the same stretch at the same speed)
        if diff <= 0.02:
            break
        avail_src = (x["s_end"] - x["src_start"]) - x["src_len"]
        grow = min(diff, max(0.0, avail_src) / x["speed"])
        x["src_len"] += grow * x["speed"]; x["out_len"] += grow; diff -= grow
    if diff > 0.02:  # then the finish shot (only inside its own range, never repeating other footage)
        f = segs[-1]
        grow = min(diff, max(0.0, fin_avail - f["src_len"]))
        f["src_len"] += grow; f["out_len"] += grow; diff -= grow
    if diff > 0.02:  # then the hook (inside its own range)
        h = segs[0]
        grow = min(diff, max(0.0, (p["hook"]["end"] - p["hook"]["start"]) - h["src_len"]))
        h["src_len"] += grow; h["out_len"] += grow; diff -= grow
    # still short: the raw clip is too short for this length -> the video is simply shorter (no repeats)
    while diff < -0.02:  # too long: shorten the longest step, else the finish
        tgt = max(st, key=lambda x: x["out_len"]) if st else segs[-1]
        cut = min(-diff, tgt["out_len"] - 1.5)
        if cut <= 0.01:
            tgt = segs[-1]; cut = min(-diff, tgt["out_len"] - 1.0)
            if cut <= 0.01:
                break
        tgt["out_len"] -= cut; tgt["src_len"] -= cut * tgt["speed"]; diff += cut
    for x in segs:
        x["out_len"] = round(x["out_len"], 3); x["src_len"] = round(x["src_len"], 3)
        x.pop("s_end", None); x.pop("s_start", None)
    return segs


# ---------------------------------------------------------------- drawing
def esc_path(p):
    return p.replace("\\", "\\\\").replace(":", "\\:").replace("'", "\\'")


def wrap(text, size, maxw=640):
    """Wrap to lines that fit `maxw` px (Anton is narrow: ~0.42 em per character)."""
    if not text:
        return [], size
    while size > 34:
        per = max(6, int(maxw / (size * 0.44)))
        lines = textwrap.wrap(text, per, break_long_words=True)
        if len(lines) <= 2:
            return lines, size
        size -= 4
    return textwrap.wrap(text, max(6, int(maxw / (size * 0.44))))[:3], size


def text_filters(folder, idx, lines, size, y0, color="white", border=5, key="c"):
    out = []
    for j, ln in enumerate(lines):
        tf = os.path.join(folder, f"{key}{idx}_{j}.txt")
        open(tf, "w", encoding="utf8").write(ln)
        out.append(f"drawtext=fontfile='{esc_path(FONT)}':textfile='{esc_path(tf)}':expansion=none:"
                   f"fontsize={size}:fontcolor={color}:borderw={border}:bordercolor=black@0.85:"
                   f"shadowx=0:shadowy=3:shadowcolor=black@0.5:x=(w-text_w)/2:y={y0 + j * int(size * 1.18)}")
    return out


def speed_label(sp):
    return ("x%d speed" % sp) if float(sp).is_integer() else ("x%s speed" % sp)


def seg_filters(folder, i, seg, meta, portrait):
    if portrait:
        base = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
    else:  # landscape phone video: fit in the middle on a blurred copy
        base = (f"split[a{i}][b{i}];[a{i}]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=20:2[bg{i}];"
                f"[b{i}]scale={W}:-2[fg{i}];[bg{i}][fg{i}]overlay=0:(H-h)/2")
    f = [f"setpts=(PTS-STARTPTS)/{seg['speed']}", f"fps={FPS}", base, "setsar=1"]
    wm = (meta.get("watermark") or meta.get("brand") or "").strip()[:24]
    if wm:
        tf = os.path.join(folder, f"wm{i}.txt"); open(tf, "w", encoding="utf8").write(wm)
        f.append(f"drawtext=fontfile='{esc_path(FONT)}':textfile='{esc_path(tf)}':expansion=none:fontsize=30:"
                 f"fontcolor=white@0.75:borderw=2:bordercolor=black@0.35:x=26:y=30")
    if seg["speed"] > 1:
        tf = os.path.join(folder, f"sp{i}.txt"); open(tf, "w").write(speed_label(seg["speed"]))
        f.append(f"drawtext=fontfile='{esc_path(FONT)}':textfile='{esc_path(tf)}':expansion=none:fontsize=30:"
                 f"fontcolor={YELLOW}:borderw=3:bordercolor=black@0.8:x=w-text_w-26:y=30")
    lines, size = wrap(seg["text"], 58)
    f += text_filters(folder, i, lines, size, 170)
    if seg["kind"] == "finish":
        prod = (meta.get("product") or "").strip().upper()[:34]
        info = "  |  ".join(x for x in [(meta.get("company") or meta.get("brand") or "").strip()[:30], (meta.get("phone") or "").strip()[:20]] if x)
        if prod or info:
            f.append(f"drawbox=x=0:y={H - 252}:w={W}:h=164:color=black@0.62:t=fill")
            if prod:
                pl, ps = wrap(prod, 56, 660)
                f += text_filters(folder, i, pl[:1], ps, H - 236, YELLOW, 3, "p")
            if info:
                f += text_filters(folder, i, [info], 32, H - 152, "white", 2, "i")
    return ",".join(f)


# ---------------------------------------------------------------- music (made here, royalty-free)
def beat(seconds, path, bpm=133, seed=7):
    """A simple upbeat loop: kick, offbeat hat, plucked chords. Mono 44.1 kHz WAV."""
    sr = 44100
    beat_s = 60.0 / bpm
    bar = int(sr * beat_s * 4)
    rnd = random.Random(seed)
    noise = [rnd.uniform(-1, 1) for _ in range(int(sr * 0.05))]
    chords = [(220.0, 277.18, 329.63), (196.0, 246.94, 293.66), (174.61, 220.0, 261.63), (196.0, 246.94, 329.63)]
    bars = []
    for ci, ch in enumerate(chords):
        buf = array.array("f", [0.0]) * bar
        for b in range(4):
            o = int(b * beat_s * sr)
            for k in range(int(sr * 0.22)):  # kick
                t = k / sr
                buf[o + k] += 0.9 * math.sin(2 * math.pi * (50 + 70 * math.exp(-t * 30)) * t) * math.exp(-t * 14)
            ho = o + int(beat_s * sr / 2)
            for k in range(len(noise)):  # hat on the offbeat
                if ho + k < bar:
                    buf[ho + k] += 0.18 * noise[k] * math.exp(-k / sr * 70)
            for half in (0, 1):  # chord plucks, 8th notes
                po = o + int(half * beat_s * sr / 2)
                for k in range(int(sr * 0.2)):
                    if po + k >= bar - int(sr * 0.06):  # short gap at the end of each bar
                        break
                    t = k / sr; env = math.exp(-t * 9)
                    s = sum(math.sin(2 * math.pi * fq * t) + 0.45 * math.sin(4 * math.pi * fq * t)
                            + 0.25 * math.sin(6 * math.pi * fq * t) + 0.12 * math.sin(8 * math.pi * fq * t) for fq in ch)
                    buf[po + k] += 0.1 * env * s
            for k in range(int(beat_s * sr * 0.9)):  # bass on every beat (root, an octave down)
                t = k / sr
                buf[o + k] += 0.22 * math.sin(math.pi * ch[0] * t) * math.exp(-t * 4)
        bars.append(buf)
    total = int(seconds * sr)
    out = array.array("h")
    i = 0
    while len(out) < total:
        for v in bars[i % 4]:
            out.append(int(max(-1.0, min(1.0, v * 0.75)) * 32000))
        i += 1
    del out[total:]
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(out.tobytes())
    return path


# ---------------------------------------------------------------- render
def render(src, plan, meta, total, out, folder=None):
    folder = os.path.abspath(folder or os.path.dirname(os.path.abspath(out)))
    work = os.path.join(folder, f"w{int(total)}")
    os.makedirs(work, exist_ok=True)
    info = probe(src)
    portrait = info["h"] >= info["w"]
    segs = timeline(plan, info["duration"], float(total))
    total = round(sum(x["out_len"] for x in segs), 3)  # can be shorter than asked when the raw clip is short
    music = (meta.get("music") or "beat")
    keep_sound = music == "original" and info["audio"]
    files = []
    for i, s in enumerate(segs):
        sf = os.path.join(work, f"s{i}.mp4")
        vf = seg_filters(work, i, s, meta, portrait)
        cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{s['src_start']:.3f}", "-t", f"{s['src_len'] + 0.05:.3f}", "-i", src]
        if keep_sound and s["speed"] == 1:
            cmd += ["-filter_complex", f"[0:v]{vf}[v];[0:a]aresample=44100,asetpts=PTS-STARTPTS,aformat=channel_layouts=mono[a]", "-map", "[v]", "-map", "[a]"]
        elif keep_sound:  # sped-up parts: quiet (fast speech sounds silly)
            cmd += ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-filter_complex", f"[0:v]{vf}[v]", "-map", "[v]", "-map", "1:a"]
        else:
            cmd += ["-filter_complex", f"[0:v]{vf}[v]", "-map", "[v]"]
        cmd += ["-t", f"{s['out_len']:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                "-pix_fmt", "yuv420p", "-profile:v", "main"]
        cmd += (["-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "1"] if keep_sound else ["-an"])
        cmd += [sf]
        run(cmd)
        files.append(sf)
    lst = os.path.join(work, "list.txt")
    open(lst, "w").write("".join(f"file '{f}'\n" for f in files))
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst]
    if music == "beat":
        bw = beat(total + 1, os.path.join(work, "beat.wav"))
        cmd += ["-i", bw, "-map", "0:v", "-map", "1:a", "-af", f"afade=t=out:st={total - 1.2}:d=1.2", "-c:v", "copy",
                "-c:a", "aac", "-b:a", "160k", "-ac", "1"]
    elif keep_sound:
        cmd += ["-map", "0:v", "-map", "0:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k"]
    else:
        cmd += ["-map", "0:v", "-c:v", "copy", "-an"]
    cmd += ["-t", f"{total:.3f}", "-movflags", "+faststart", out]
    run(cmd)
    for f in os.listdir(work):
        try: os.remove(os.path.join(work, f))
        except OSError: pass
    os.rmdir(work)
    return segs


def thumb(src, t, path):
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{max(0.0, t):.2f}", "-i", src, "-frames:v", "1",
         "-vf", "scale=180:320:force_original_aspect_ratio=decrease", "-q:v", "5", path], 60)
    return path


if __name__ == "__main__":
    if sys.argv[1] == "analyse":
        i = analyse(sys.argv[2], sys.argv[3]); i.pop("motion"); print(json.dumps(i, indent=1))
    elif sys.argv[1] == "render":
        plan = json.load(open(sys.argv[3])); meta = json.load(open(sys.argv[4]))
        print(json.dumps(render(sys.argv[2], plan, meta, float(sys.argv[5]), sys.argv[6]), indent=1))
    elif sys.argv[1] == "timeline":
        print(json.dumps(timeline(json.load(open(sys.argv[2])), float(sys.argv[3]), float(sys.argv[4])), indent=1))
