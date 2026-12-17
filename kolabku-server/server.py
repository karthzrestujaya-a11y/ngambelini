#!/usr/bin/env python3
"""KolabKu convert server. Converts one uploaded video into 4 sizes.
Rules: token on every call except /health; files deleted after 5 hours."""
import os, re, sys, json, time, uuid, shutil, threading, subprocess, hmac, urllib.request
from flask import Flask, request, jsonify, send_from_directory, abort, make_response, send_file

TOKEN = os.environ.get("KK_TOKEN", "")
DATA = os.environ.get("KK_DATA", "/var/lib/kolabku-convert")
KEEP_SECONDS = 5 * 3600
MAX_MB = 200
SIZES = {  # name: (width, height)
    "tall": (1080, 1920),    # TikTok / Reels / Shorts
    "feed": (1080, 1350),    # Instagram feed 4:5
    "square": (1080, 1080),
    "wide": (1920, 1080),    # YouTube
}
SB_URL = os.environ.get("KK_SB_URL", "https://okotkpoagvnrktpsftap.supabase.co")
SB_KEY = os.environ.get("KK_SB_KEY", "")          # the public (publishable) key, same as in the web page
ORIGINS = ("https://ngambelini.com", "https://www.ngambelini.com") + tuple(x for x in os.environ.get("KK_EXTRA_ORIGINS", "").split(",") if x)
WORKER = os.environ.get("KK_WORKER", "/opt/kolabku-convert/render_worker.py")
SLOTS = threading.Semaphore(int(os.environ.get("KK_WORKERS", "1")))
JOBS = {}      # id -> {uid, status, error, t}
_UCACHE = {}   # token -> (uid, expires)
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_MB * 1024 * 1024
os.makedirs(DATA, exist_ok=True)

def authed():
    got = request.headers.get("X-Token", "")
    return bool(TOKEN) and hmac.compare_digest(got, TOKEN)

def user_id():
    """Customer login check: ask Supabase who this bearer token belongs to (read only)."""
    h = request.headers.get("Authorization", "")
    if not h.startswith("Bearer ") or len(h) > 4000:
        return None
    tok = h[7:]
    c = _UCACHE.get(tok)
    if c and c[1] > time.time():
        return c[0]
    try:
        rq = urllib.request.Request(SB_URL + "/auth/v1/user", headers={"Authorization": "Bearer " + tok, "apikey": SB_KEY})
        with urllib.request.urlopen(rq, timeout=10) as r:
            uid = json.load(r).get("id")
    except Exception:
        return None
    if uid:
        _UCACHE[tok] = (uid, time.time() + 120)
    return uid

@app.before_request
def guard():
    if request.path == "/health" or request.method == "OPTIONS":
        return None
    if request.path.startswith("/render") or request.path in ("/mux", "/speech", "/convert"):
        uid = user_id()
        if not uid:
            abort(401)
        request.uid = uid
        return None
    if not authed():
        abort(401)

@app.after_request
def cors(resp):
    o = request.headers.get("Origin", "")
    if o in ORIGINS:
        resp.headers["Access-Control-Allow-Origin"] = o
        resp.headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type, X-Video-Bytes"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, DELETE, OPTIONS"
        resp.headers["Vary"] = "Origin"
    return resp

@app.get("/health")
def health():
    return jsonify(ok=True, ffmpeg=shutil.which("ffmpeg") is not None)

def convert(src, dst, w, h):
    vf = (f"scale={w}:{h}:force_original_aspect_ratio=decrease,"
          f"pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,setsar=1")
    cmd = ["ffmpeg", "-y", "-i", src, "-vf", vf,
           "-c:v", "libx264", "-profile:v", "main", "-level", "4.0",
           "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "23",
           "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", dst]
    subprocess.run(cmd, check=True, capture_output=True, timeout=900)

@app.post("/convert")
def do_convert():
    f = request.files.get("video")
    if not f:
        return jsonify(error="send the file in field 'video'"), 400
    job = uuid.uuid4().hex[:16]
    folder = os.path.join(DATA, job)
    os.makedirs(folder)
    src = os.path.join(folder, "original")
    f.save(src)
    out = {}
    try:
        for name, (w, h) in SIZES.items():
            convert(src, os.path.join(folder, f"{name}.mp4"), w, h)
            out[name] = f"/files/{job}/{name}.mp4"
    except Exception as e:
        shutil.rmtree(folder, ignore_errors=True)
        return jsonify(error="conversion failed"), 500
    os.remove(src)  # original not kept
    return jsonify(job=job, files=out, deleted_after_hours=5)

MUX_SLOTS = threading.Semaphore(2)

@app.post("/mux")
def mux():
    """Join a clean sound track (WAV, built on the phone) to the recorded video.
    Body = <video bytes><wav bytes>; header X-Video-Bytes = length of the video part.
    Video is copied as is; only the sound is replaced."""
    try:
        vb = int(request.headers.get("X-Video-Bytes", "0"))
    except ValueError:
        vb = 0
    body = request.get_data(cache=False)
    if vb <= 0 or vb >= len(body) or body[vb:vb + 4] != b"RIFF":
        return jsonify(ok=False, error="bad body"), 400
    folder = os.path.join(DATA, "mux_" + uuid.uuid4().hex[:16])
    os.makedirs(folder)
    vf, af, of = (os.path.join(folder, n) for n in ("v.mp4", "a.wav", "out.mp4"))
    try:
        with open(vf, "wb") as f:
            f.write(body[:vb])
        with open(af, "wb") as f:
            f.write(body[vb:])
        del body
        with MUX_SLOTS:
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", vf, "-i", af,
                            "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                            "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2",
                            "-shortest", "-movflags", "+faststart", of],
                           check=True, capture_output=True, timeout=300)
        with open(of, "rb") as f:
            data = f.read()
        resp = make_response(data)
        resp.headers["Content-Type"] = "video/mp4"
        return resp
    except Exception as e:
        print("mux failed", repr(e)[:300], file=sys.stderr, flush=True)
        return jsonify(ok=False, error="mux failed"), 500
    finally:
        shutil.rmtree(folder, ignore_errors=True)

@app.get("/files/<job>/<name>")
def get_file(job, name):
    if not re.fullmatch(r"[0-9a-f]{16}", job) or not re.fullmatch(r"[a-z]+\.mp4", name):
        abort(404)
    return send_from_directory(os.path.join(DATA, job), name, as_attachment=True)

@app.delete("/files/<job>")
def delete_job(job):
    if not re.fullmatch(r"[0-9a-f]{16}", job):
        abort(404)
    shutil.rmtree(os.path.join(DATA, job), ignore_errors=True)
    return jsonify(deleted=True)

def run_render(job):
    folder = os.path.join(DATA, job)
    J = JOBS[job]
    with SLOTS:
        J["status"] = "rendering"
        try:
            subprocess.run([sys.executable, WORKER, folder], check=True, capture_output=True, timeout=600)
            subprocess.run(["ffmpeg", "-y", "-i", os.path.join(folder, "out.webm"),
                            "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "21",
                            "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", os.path.join(folder, "main.mp4")],
                           check=True, capture_output=True, timeout=600)
            J["status"] = "done"
        except Exception as e:
            J["status"] = "error"
            J["error"] = "render failed"
        for n in ("clip.bin", "out.webm", "job.json"):   # customer's original and data not kept
            try: os.remove(os.path.join(folder, n))
            except OSError: pass

@app.post("/render")
def render_start():
    f = request.files.get("clip")
    try:
        job_json = json.loads(request.form.get("job", ""))
    except Exception:
        job_json = None
    if not f or not isinstance(job_json, dict):
        return jsonify(error="send 'clip' and 'job'"), 400
    for j in JOBS.values():       # one running job per customer
        if j["uid"] == request.uid and j["status"] in ("queued", "rendering"):
            return jsonify(error="busy", message="You already have a video being made."), 429
    if sum(1 for j in JOBS.values() if j["status"] in ("queued", "rendering")) >= 6:
        return jsonify(error="busy", message="Server is busy. Please try again in a minute."), 429
    job = uuid.uuid4().hex[:16]
    folder = os.path.join(DATA, job)
    os.makedirs(folder)
    f.save(os.path.join(folder, "clip.bin"))
    json.dump(job_json, open(os.path.join(folder, "job.json"), "w"))
    JOBS[job] = {"uid": request.uid, "status": "queued", "t": time.time()}
    threading.Thread(target=run_render, args=(job,), daemon=True).start()
    return jsonify(id=job)

def _mine(job):
    j = JOBS.get(job)
    if not re.fullmatch(r"[0-9a-f]{16}", job) or not j or j["uid"] != request.uid:
        abort(404)
    return j

@app.get("/render/<job>/status")
def render_status(job):
    j = _mine(job)
    return jsonify(status=j["status"], error=j.get("error"))

@app.get("/render/<job>/file")
def render_file(job):
    j = _mine(job)
    p = os.path.join(DATA, job, "main.mp4")
    if j["status"] != "done" or not os.path.isfile(p):
        abort(404)
    return send_file(p, mimetype="video/mp4")

@app.delete("/render/<job>")
def render_delete(job):
    _mine(job)
    shutil.rmtree(os.path.join(DATA, job), ignore_errors=True)
    JOBS.pop(job, None)
    return jsonify(deleted=True)

# ---- speech timer: exact start/end of each spoken sentence (so the new voice lines start when each person starts) ----
_WM = None
_WM_LOCK = threading.Lock()

def _whisper():
    global _WM
    if _WM is None:
        from faster_whisper import WhisperModel
        _WM = WhisperModel(os.environ.get("KK_WHISPER", "small"), device="cpu", compute_type="int8", cpu_threads=2)
    return _WM

@app.post("/speech")
def speech():
    """Body = 16 kHz mono 16-bit WAV of the original video's sound (built in the browser, under 3 MB for 60 s).
    Returns the spoken sentences with start/end seconds Audio is not kept."""
    body = request.get_data(cache=False)
    if len(body) < 1000 or body[:4] != b"RIFF" or len(body) > 8 * 1024 * 1024:
        return jsonify(ok=False, error="bad body"), 400
    import io, wave
    try:
        import numpy as np
        w = wave.open(io.BytesIO(body))
        if w.getframerate() != 16000 or w.getnchannels() != 1 or w.getsampwidth() != 2:
            return jsonify(ok=False, error="need 16 kHz mono 16-bit"), 400
        a = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype("float32") / 32768
        del body
        t0 = time.time()
        with _WM_LOCK:
            segs, info = _whisper().transcribe(a, vad_filter=True, beam_size=1)
            out = [{"s": round(g.start, 2), "e": round(g.end, 2)} for g in segs if g.end > g.start]
        return jsonify(ok=True, lang=info.language, segs=out, secs=round(time.time() - t0, 1))
    except Exception as e:
        print("speech failed", repr(e)[:300], file=sys.stderr, flush=True)
        return jsonify(ok=False, error="speech failed"), 500


def cleaner():
    while True:
        now = time.time()
        for d in os.listdir(DATA):
            p = os.path.join(DATA, d)
            if os.path.isdir(p) and now - os.path.getmtime(p) > KEEP_SECONDS:
                shutil.rmtree(p, ignore_errors=True)
                JOBS.pop(d, None)
        time.sleep(600)

threading.Thread(target=cleaner, daemon=True).start()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=8080, threaded=True)
