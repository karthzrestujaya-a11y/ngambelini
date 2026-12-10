#!/usr/bin/env python3
"""Render one KolabKu video in headless Chrome using the app's own video maker.
usage: render_worker.py JOBDIR   (JOBDIR has clip.bin + job.json; writes out.webm)"""
import asyncio, json, os, sys, time, base64, mimetypes
from playwright.async_api import async_playwright

APP_URL = "https://ngambelini.com/kolabku/app/"
LOCAL_ROOT = os.environ.get("KK_LOCAL_ROOT")          # test only: serve the site from a folder
CHROME = os.environ.get("KK_CHROME", "/usr/bin/google-chrome")
MAX_SECS = int(os.environ.get("KK_MAX_SECS", "240"))

async def main(jd):
    job = json.load(open(os.path.join(jd, "job.json")))
    clip = open(os.path.join(jd, "clip.bin"), "rb").read()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required", "--disable-gpu", "--disable-dev-shm-usage"])
        pg = await b.new_page(viewport={"width": 480, "height": 900})
        html = None
        async def rt(r):
            u = r.request.url
            host = u.split("/")[2] if "//" in u else ""
            base = u.split("?")[0]
            if base.rstrip("/") == APP_URL.rstrip("/") or base.endswith("/kolabku/app/index.html"):
                if LOCAL_ROOT:
                    h = open(LOCAL_ROOT + "/kolabku/app/index.html").read()
                else:
                    resp = await r.fetch()
                    h = (await resp.body()).decode("utf8", "replace")
                h = h.replace("try{window.kkLoadMe=loadMe;", "window.__kk={S:S,run:run,kkLoad:kkLoad,vid:vid,$:$,setApi:function(f){api=f}};try{window.kkLoadMe=loadMe;", 1)
                return await r.fulfill(status=200, body=h, content_type="text/html")
            if host.endswith("ngambelini.com") or host.startswith("localhost"):
                if LOCAL_ROOT:
                    fp = LOCAL_ROOT + "/" + u.split(host, 1)[1].split("?")[0].lstrip("/")
                    if os.path.isfile(fp):
                        return await r.fulfill(status=200, body=open(fp, "rb").read(), content_type=mimetypes.guess_type(fp)[0] or "application/octet-stream")
                    return await r.fulfill(status=404, body="")
                return await r.continue_()
            if host.endswith("fonts.googleapis.com") or host.endswith("fonts.gstatic.com"):
                return await r.continue_()
            await r.fulfill(status=200, body="{}", content_type="application/json")   # block analytics, supabase, etc.
        await pg.route("**/*", rt)
        await pg.goto(APP_URL, wait_until="domcontentloaded")
        await pg.wait_for_function("window.__kk", timeout=30000)
        await pg.evaluate("""async (a)=>{
          var dub=a.job.dub||null;
          __kk.setApi(async function(act){ if(act==='dub'&&dub) return dub; return {}; });
          window.KK_SRV=null; var S=__kk.S,vid=__kk.vid,$=__kk.$;
          var bin=atob(a.clip),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
          var ok=await __kk.kkLoad(new File([u],'clip.mp4',{type:a.job.clipType||'video/mp4'}));
          if(!ok) throw new Error('clip has no picture');
          Object.assign(S,a.job.S||{}); S.dubBufs=null; S.dubKey=''; S.loc={}; S.syncC={};
          if(!S.duration) S.duration=vid.duration;
          var c=a.job.checks||{}; Object.keys(c).forEach(function(k){var e=$(k); if(e) e.checked=!!c[k]});
          var v=a.job.vals||{};   Object.keys(v).forEach(function(k){var e=$(k); if(e) e.value=v[k]});
        }""", {"clip": base64.b64encode(clip).decode(), "job": job})
        t0 = time.time()
        await pg.evaluate("__kk.run(true).catch(e=>{window.__err=String(e&&e.message||e)})")
        got = False
        while time.time() - t0 < MAX_SECS:
            await pg.wait_for_timeout(500)
            if await pg.evaluate("!!document.getElementById('newV')"): got = True; break
            err = await pg.evaluate("window.__err||''")
            if err: raise SystemExit("render error: " + err)
        if not got: raise SystemExit("render timeout")
        n = await pg.evaluate("""async()=>{var r=await fetch(document.getElementById('newV').src);var bl=await r.blob();window.__bl=bl;return bl.size}""")
        out = open(os.path.join(jd, "out.webm"), "wb")
        off = 0
        while off < n:
            chunk = await pg.evaluate("""async([o,l])=>{var u=new Uint8Array(await window.__bl.slice(o,o+l).arrayBuffer());var s='';for(var i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)}""", [off, 2_000_000])
            out.write(base64.b64decode(chunk)); off += 2_000_000
        out.close()
        print("ok", round(time.time() - t0, 1), "s", n, "bytes")
        await b.close()

asyncio.run(main(sys.argv[1]))
