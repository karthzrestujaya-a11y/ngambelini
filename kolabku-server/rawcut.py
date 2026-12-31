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
import os, sys, json, math, subprocess, textwrap
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rawmusic   # background music made in code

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


FALLBACK_TR = {  # simple ready captions per country when the AI is not reachable
    "MY": FALLBACK,
    "ID": {"hook": "Kalian kira ini susah?", "steps": ["Pertama, liat nih...", "Terus gini", "Gampang kok", "Dikit lagi...", "Rapihin dikit", "Langkah terakhir!"], "finish": "BERES! Gampang banget"},
    "PH": {"hook": "Akala mo mahirap 'to?", "steps": ["Una, panoorin mo...", "Tapos ganito", "Madali lang pala", "Konti na lang...", "Ayusin nang konti", "Huling step!"], "finish": "TAPOS! Ang dali, grabe"},
    "TH": {"hook": "คิดว่ายากไหม?", "steps": ["อันดับแรก ดูนี่...", "ต่อด้วยแบบนี้", "ง่ายนิดเดียว", "อีกนิดเดียว...", "เก็บงานนิดหน่อย", "ขั้นตอนสุดท้าย!"], "finish": "เสร็จแล้ว! ง่ายสุดๆ"},
    "VN": {"hook": "Bạn nghĩ cái này khó hả?", "steps": ["Đầu tiên, xem nè...", "Rồi làm vầy", "Dễ lắm luôn", "Sắp xong rồi...", "Chỉnh lại xíu", "Bước cuối!"], "finish": "XONG! Dễ quá trời"},
    "BR": {"hook": "Acha que isso é difícil?", "steps": ["Primeiro, olha isso...", "Depois assim", "É fácil, viu", "Falta pouco...", "Só um ajuste", "Último passo!"], "finish": "PRONTO! Fácil demais"},
    "TA": {"hook": "இது கஷ்டம்னு நினைக்கிறீங்களா?", "steps": ["முதல்ல இதை பாருங்க...", "அப்புறம் இப்படி", "ரொம்ப ஈஸி தான்", "கொஞ்சம் தான் பாக்கி...", "கொஞ்சம் சரி பண்ணுங்க", "கடைசி step!"], "finish": "முடிஞ்சது! ரொம்ப ஈஸி"},
    "TR": {"hook": "Bunun zor olduğunu mu sanıyorsun?", "steps": ["Önce şuna bak...", "Sonra böyle", "Aslında çok kolay", "Az kaldı...", "Biraz toparla", "Son adım!"], "finish": "BİTTİ! Çok kolay kanka"},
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
    tr = {cc: {"hook": t["hook"], "steps": t["steps"][:len(steps)], "finish": t["finish"]} for cc, t in FALLBACK_TR.items()}
    return {"hook": hook, "steps": steps, "finish": finish, "tr": tr, "source": "fallback"}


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
         "steps": [dict(rng(st), i=k) for k, st in enumerate((plan.get("steps") or [])[:8])]}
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
                         "out_len": src_len / sp, "text": s["text"], "i": s["i"], "s_end": s["end"], "s_start": s["start"]})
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


FONTS = {"latin": FONT, "tamil": os.path.join(HERE, "fonts", "NotoSansTamil-CondensedBlack.ttf"),
         "thai": os.path.join(HERE, "fonts", "Kanit-Bold.ttf")}


def font_for(text):
    """Anton covers Latin incl. Vietnamese, Turkish, Portuguese. Tamil and Thai need their own fonts."""
    for ch in text or "":
        o = ord(ch)
        if 0x0B80 <= o <= 0x0BFF:
            return FONTS["tamil"]
        if 0x0E00 <= o <= 0x0E7F:
            return FONTS["thai"]
    return FONTS["latin"]


_PIL = {}
def text_w(text, size, font):
    try:
        from PIL import ImageFont
        k = (font, size)
        if k not in _PIL:
            _PIL[k] = ImageFont.truetype(font, size)
        return _PIL[k].getlength(text)
    except Exception:  # no Pillow: Anton ~0.44 em per char, Thai/Tamil wider
        return len(text) * size * (0.44 if font == FONTS["latin"] else 0.62)


def script_runs(text):
    """Split a line into runs that each use one font (Latin/Anton, Tamil, Thai). Spaces, digits and
    punctuation stay with the run before them. Each run is shaped on its own, so a Tamil word after a
    Latin word still gets its vowel signs and ligatures right (HarfBuzz guesses one script per run)."""
    def kind(ch):
        o = ord(ch)
        if 0x0B80 <= o <= 0x0BFF: return "tamil"
        if 0x0E00 <= o <= 0x0E7F: return "thai"
        if ch.isalpha(): return "latin"
        return None
    runs = []
    for ch in text:
        k = kind(ch)
        if runs and (k is None or k == runs[-1][0]):
            runs[-1][1] += ch
        elif not runs and k is None:
            runs.append([None, ch])
        elif runs and runs[-1][0] is None:
            runs[-1][0] = k; runs[-1][1] += ch
        else:
            runs.append([k, ch])
    return [(FONTS.get(k or "latin"), t) for k, t in runs]


def measure(text, size):
    return sum(text_w(t, size, f) for f, t in script_runs(text))


def wrap(text, size, maxw=640):
    """Break into at most 2 lines that fit `maxw` px; shrink the font if needed (any script)."""
    if not text:
        return [], size
    words = text.split()
    while True:
        lines, cur = [], ""
        for w_ in words:
            t = (cur + " " + w_).strip()
            if cur and measure(t, size) > maxw:
                lines.append(cur); cur = w_
            else:
                cur = t
        if cur:
            lines.append(cur)
        if (len(lines) <= 2 and all(measure(l, size) <= maxw for l in lines)) or size <= 30:
            return lines[:3], size
        size -= 3


CAPTIONS = "raqm-png-1"  # shown on /health so we can see which caption engine is live


def _rgba(color, alpha=1.0):
    from PIL import ImageColor
    c = color
    if "@" in c:
        c, a_ = c.split("@"); alpha = float(a_)
    if c.startswith("0x"):
        c = "#" + c[2:]
    r, g, b_ = ImageColor.getrgb(c)[:3]
    return (r, g, b_, int(255 * alpha))


def text_png(path, line, size, color="white", border=5, shadow=True, align="center"):
    """Draw one caption line to a transparent PNG with Pillow + libraqm (HarfBuzz shaping), so every
    script (Tamil vowel signs, Thai tone marks, Vietnamese accents) is shaped correctly. ffmpeg's own
    drawtext on Ubuntu has no shaping and breaks Tamil. Returns the PNG's width and height."""
    from PIL import Image, ImageDraw, ImageFont, features
    if not features.check("raqm"):
        raise RuntimeError("Pillow has no raqm (libraqm0): complex scripts would break")
    runs = script_runs(line)
    fonts = [(ImageFont.truetype(f, size, layout_engine=ImageFont.Layout.RAQM), t) for f, t in runs]
    ws = [fo.getlength(t) for fo, t in fonts]
    pad = border + 6
    w_img = int(sum(ws)) + 2 * pad if align != "center" else W
    h_img = int(size * 1.55) + 2 * pad
    img = Image.new("RGBA", (w_img, h_img), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    base = pad + int(size * 1.05)
    x0 = (W - sum(ws)) / 2 if align == "center" else pad
    if shadow:
        sh = Image.new("RGBA", img.size, (0, 0, 0, 0)); ds = ImageDraw.Draw(sh); x = x0
        for (fo, t), wd in zip(fonts, ws):
            ds.text((x, base + 3), t, font=fo, fill=(0, 0, 0, 128), anchor="ls",
                    stroke_width=border, stroke_fill=(0, 0, 0, 128)); x += wd
        img = Image.alpha_composite(img, sh); d = ImageDraw.Draw(img)
    x = x0
    for (fo, t), wd in zip(fonts, ws):
        d.text((x, base), t, font=fo, fill=_rgba(color), anchor="ls",
               stroke_width=border, stroke_fill=(0, 0, 0, 217)); x += wd
    img.save(path)
    return w_img, h_img, base


def text_filters(folder, idx, lines, size, y0, color="white", border=5, key="c", enable=None):
    """Captions as overlay items ("OVL", png, x, y, enable) that graph() turns into ffmpeg overlays."""
    out = []
    for j, ln in enumerate(lines):
        png = os.path.join(folder, f"{key}{idx}_{j}.png")
        _, _, base = text_png(png, ln, size, color, border)
        y = y0 + j * int(size * 1.18) + int(size * 0.92) - base
        out.append(("OVL", png, "0", str(y), enable))
    return out


def graph(items, src="[0:v]", dst="[v]", tag="g"):
    """Turn a list of filter strings and OVL items into one -filter_complex chain from src to dst."""
    parts, cur, chain, n = [], src, [], 0
    def flush(label):
        nonlocal cur, chain
        parts.append(f"{cur}{','.join(chain) or 'null'}{label}"); cur = label; chain = []
    for it in items:
        if isinstance(it, tuple):
            _, png, x, y, en = it
            n += 1
            mid = f"[{tag}m{n}]"; flush(mid)
            parts.append(f"movie='{esc_path(png)}'[{tag}o{n}]")
            e = f":enable='between(t,{en[0]:.3f},{en[1]:.3f})'" if en else ""
            nxt = f"[{tag}v{n}]"
            parts.append(f"{cur}[{tag}o{n}]overlay=x={x}:y={y}:eof_action=repeat:format=auto{e}{nxt}"); cur = nxt
        else:
            chain.append(it)
    flush(dst)
    return ";".join(parts)


def speed_label(sp):
    return ("x%d speed" % sp) if float(sp).is_integer() else ("x%s speed" % sp)


def seg_filters(folder, i, seg, meta, portrait, captions=True):
    if portrait:
        base = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
    else:  # landscape phone video: fit in the middle on a blurred copy
        base = (f"split[a{i}][b{i}];[a{i}]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=20:2[bg{i}];"
                f"[b{i}]scale={W}:-2[fg{i}];[bg{i}][fg{i}]overlay=0:(H-h)/2")
    f = [f"setpts=(PTS-STARTPTS)/{seg['speed']}", f"fps={FPS}", base, "setsar=1"]
    wm = (meta.get("watermark") or meta.get("brand") or "").strip()[:24]
    if wm:
        png = os.path.join(folder, f"wm{i}.png")
        _, _, base = text_png(png, wm, 30, "white@0.75", 2, shadow=False, align="left")
        f.append(("OVL", png, "18", str(30 + 27 - base), None))
    if seg["speed"] > 1:
        tf = os.path.join(folder, f"sp{i}.txt"); open(tf, "w").write(speed_label(seg["speed"]))
        f.append(f"drawtext=fontfile='{esc_path(FONT)}':textfile='{esc_path(tf)}':expansion=none:fontsize=30:"
                 f"fontcolor={YELLOW}:borderw=3:bordercolor=black@0.8:x=w-text_w-26:y=30")
    if captions:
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
    return f


# ---------------------------------------------------------------- render
def music_for(meta, country=None):
    """'beat' (old name) -> fast; 'local' -> the country's own flavour; 'original'/'none' -> no music."""
    m = (meta.get("music") or "fast")
    if m == "beat":
        m = "fast"
    if m == "local":
        m = rawmusic.LOCAL.get(country or "MY", "fast")
    return m


def render_base(src, plan, meta, total, work):
    """Cut, speed up, watermark, speed labels and end card: everything that is the same in every country."""
    info = probe(src)
    portrait = info["h"] >= info["w"]
    segs = timeline(plan, info["duration"], float(total))
    keep_sound = meta.get("music") == "original" and info["audio"]
    files = []
    for i, s in enumerate(segs):
        sf = os.path.join(work, f"s{i}.mp4")
        vf = seg_filters(work, i, s, meta, portrait, captions=False)
        cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{s['src_start']:.3f}", "-t", f"{s['src_len'] + 0.05:.3f}", "-i", src]
        if keep_sound and s["speed"] == 1:
            cmd += ["-filter_complex", f"{graph(vf, tag=f's{i}')};[0:a]aresample=44100,asetpts=PTS-STARTPTS,aformat=channel_layouts=mono[a]", "-map", "[v]", "-map", "[a]"]
        elif keep_sound:  # sped-up parts: quiet (fast speech sounds silly)
            cmd += ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-filter_complex", graph(vf, tag=f"s{i}"), "-map", "[v]", "-map", "1:a"]
        else:
            cmd += ["-filter_complex", graph(vf, tag=f"s{i}"), "-map", "[v]"]
        cmd += ["-t", f"{s['out_len']:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
                "-pix_fmt", "yuv420p", "-profile:v", "main"]
        cmd += (["-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "1"] if keep_sound else ["-an"])
        run(cmd + [sf])
        files.append(sf)
    lst = os.path.join(work, "list.txt")
    open(lst, "w").write("".join(f"file '{f}'\n" for f in files))
    base = os.path.join(work, "base.mp4")
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", base])
    t = 0.0
    for s in segs:
        s["t0"] = round(t, 3); t += s["out_len"]; s["t1"] = round(t, 3)
    return base, segs, keep_sound


def texts_for(plan, segs, country=None):
    """Caption for each part in one country's language (plan['tr'][country]), else the main captions."""
    tr = ((plan.get("tr") or {}).get(country) or {}) if country else {}
    out = []
    steps_tr = tr.get("steps") or []
    for s in segs:
        if s["kind"] == "step":
            k = s.get("i", -1)
            t = steps_tr[k] if 0 <= k < len(steps_tr) and steps_tr[k] else s["text"]
            t = t.get("text", "") if isinstance(t, dict) else t
        else:
            t = tr.get(s["kind"]) or s["text"]
            t = t.get("text", "") if isinstance(t, dict) else t
        out.append(str(t or "").strip()[:60])
    return out


def finish_pass(base, segs, texts, music, keep_sound, out, work, key="c"):
    """Burn one language's captions over the shared base and add that country's music."""
    total = segs[-1]["t1"]
    f = []
    for i, (s, txt) in enumerate(zip(segs, texts)):
        lines, size = wrap(txt, 58)
        f += text_filters(work, i, lines, size, 170, key=f"{key}x", enable=(s["t0"], s["t1"] - 0.001))
    vf = graph(f, tag=key)
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", base]
    if music not in ("original", "none") and music:
        wv = rawmusic.make(music, total + 1, os.path.join(work, f"m_{key}.wav"))
        cmd += ["-i", wv, "-filter_complex", f"{vf};[1:a]afade=t=out:st={max(0, total - 1.2):.2f}:d=1.2[a]", "-map", "[v]", "-map", "[a]",
                "-c:a", "aac", "-b:a", "160k", "-ac", "1"]
    elif keep_sound:
        cmd += ["-filter_complex", vf, "-map", "[v]", "-map", "0:a", "-c:a", "aac", "-b:a", "128k"]
    else:
        cmd += ["-filter_complex", vf, "-map", "[v]", "-an"]
    cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-profile:v", "main",
            "-t", f"{total:.3f}", "-movflags", "+faststart", out]
    run(cmd)


def _clean(work):
    for f in os.listdir(work):
        try: os.remove(os.path.join(work, f))
        except OSError: pass
    try: os.rmdir(work)
    except OSError: pass


def render_multi(src, plan, meta, total, jobs, folder):
    """jobs: [(country or None, out_path)]. One cut for all; captions + music per country."""
    folder = os.path.abspath(folder)
    work = os.path.join(folder, f"w{int(total)}")
    os.makedirs(work, exist_ok=True)
    try:
        base, segs, keep_sound = render_base(src, plan, meta, total, work)
        for n, (cc, out) in enumerate(jobs):
            finish_pass(base, segs, texts_for(plan, segs, cc), music_for(meta, cc), keep_sound, out, work, key=f"k{n}")
    finally:
        _clean(work)
    for s in segs:
        s.pop("t0", None); s.pop("t1", None)
    return segs


def render(src, plan, meta, total, out, folder=None):
    return render_multi(src, plan, meta, total, [((meta.get("countries") or [None])[0], out)],
                        folder or os.path.dirname(os.path.abspath(out)))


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
