#!/usr/bin/env python3
"""Check KolabKu captions in every language before going live.

  python3 check_captions.py [out_folder] [--video]

1. Pillow must have raqm (text shaping), else Tamil/Thai break.
2. Every character of every country's captions must exist in the font chosen for it.
3. Draws all captions to one sheet (captions_sheet.png) to look at.
4. --video: makes a short clip per country with the real ffmpeg pipeline and puts a frame
   of each on video_sheet.png.
Exits 1 if any check fails."""
import os, sys, json, subprocess, tempfile
from PIL import Image, ImageDraw, features
from fontTools.ttLib import TTFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rawcut

SAMPLES = dict(rawcut.FALLBACK_TR)
SAMPLES["EN"] = {"hook": "Think this is hard?", "steps": ["First, look at this...", "Then like this"], "finish": "DONE! So easy"}
EXTRA = {"TA": "இந்த RJD7 டூல் யூஸ் பண்ணலாமா?", "TH": "ใช้ง่ายมาก ลองดูสิ", "VN": "Dễ ợt luôn, thử đi nè",
         "TR": "Işık, ğüşöç İĞÜŞÖÇ", "BR": "Ação, coração, você"}

out = os.path.abspath((sys.argv[1:] + ["caption_check"])[0] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "caption_check")
os.makedirs(out, exist_ok=True)
fail = []
if not features.check("raqm"):
    fail.append("Pillow has no raqm: install libraqm0 and restart")

_cmap = {}
def cmap(f):
    if f not in _cmap:
        _cmap[f] = set(TTFont(f).getBestCmap())
    return _cmap[f]

lines = []
for cc, t in SAMPLES.items():
    texts = [t.get("hook", "")] + list(t.get("steps", [])) + [t.get("finish", "")] + ([EXTRA[cc]] if cc in EXTRA else [])
    for tx in texts:
        if not tx:
            continue
        for f, run in rawcut.script_runs(tx):
            miss = sorted({c for c in run if not c.isspace() and ord(c) not in cmap(f)})
            if miss:
                fail.append(f"{cc}: font {os.path.basename(f)} lacks {''.join(miss)!r} in {tx!r}")
        lines.append((cc, tx))

rows = []
for n, (cc, tx) in enumerate(lines):
    p = os.path.join(out, f"l{n}.png")
    ls, size = rawcut.wrap(tx, 58)
    for k, l in enumerate(ls):
        pk = p.replace(".png", f"_{k}.png")
        rawcut.text_png(pk, l, size)
        rows.append((cc, pk))
sheet = Image.new("RGB", (rawcut.W + 90, sum(Image.open(p).height for _, p in rows)), (60, 70, 90))
y, d = 0, None
for cc, p in rows:
    im = Image.open(p); sheet.paste(im, (90, y), im)
    ImageDraw.Draw(sheet).text((10, y + im.height // 2), cc, fill=(255, 220, 0))
    y += im.height; os.remove(p)
sheet.save(os.path.join(out, "captions_sheet.png"))

if "--video" in sys.argv:
    src = os.path.join(out, "src.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=720x1280:r=30:d=12", "-pix_fmt", "yuv420p", src], check=True)
    plan = {"hook": {"start": 0, "end": 2, "text": rawcut.FALLBACK["hook"]},
            "steps": [{"start": 2, "end": 6, "text": rawcut.FALLBACK["steps"][0]}, {"start": 6, "end": 9, "text": rawcut.FALLBACK["steps"][1]}],
            "finish": {"start": 9, "end": 11.5, "text": rawcut.FALLBACK["finish"]},
            "tr": {cc: {"hook": EXTRA.get(cc) or t["hook"], "steps": t["steps"], "finish": t["finish"]} for cc, t in SAMPLES.items()}}
    meta = {"brand": "RJD7", "product": "RJD7 Connector Tool", "company": "Restu Jaaya", "music": "none", "countries": list(SAMPLES)}
    jobs = [(cc, os.path.join(out, f"v_{cc}.mp4")) for cc in SAMPLES]
    try:
        rawcut.render_multi(src, plan, meta, 15, jobs, out)
        frames = []
        for cc, v in jobs:
            fr = v.replace(".mp4", ".jpg")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "0.8", "-i", v, "-frames:v", "1", "-vf", "crop=720:330:0:120", fr], check=True)
            frames.append((cc, fr))
        vs = Image.new("RGB", (720 + 90, 330 * len(frames)), (40, 40, 40))
        for i, (cc, fr) in enumerate(frames):
            vs.paste(Image.open(fr), (90, i * 330)); ImageDraw.Draw(vs).text((10, i * 330 + 160), cc, fill=(255, 220, 0))
        vs.save(os.path.join(out, "video_sheet.png"))
    except Exception as e:
        fail.append(f"video render failed: {e}")

print(json.dumps({"ok": not fail, "languages": sorted(SAMPLES), "lines": len(lines), "problems": fail, "folder": out}, ensure_ascii=False, indent=1))
sys.exit(1 if fail else 0)
