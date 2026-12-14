"""Render halaman seek(t) menegak kepada MP4 (1080x1920, 30 fps).

    python render_gaya.py contoh-gaya.html                 -> out/contoh-gaya.mp4
    python render_gaya.py contoh-gaya.html --draf          -> 540x960 untuk semakan pantas
    python render_gaya.py contoh-gaya.html --pegun 1 3 5   -> out/pegun.png (lembaran bingkai pada saat tertentu)

Kontrak halaman (sama seperti enjin skill): window.seek(t), window.ready = true, window.DURATION (saat), elemen #stage.
Pelayar: Chromium Playwright, atau tetapkan CHROMIUM_PATH ke Chrome sedia ada.
"""
import argparse, asyncio, os, subprocess, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.async_api import async_playwright

HERE = Path(__file__).parent


class Senyap(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def mula_pelayan():
    pelayan = ThreadingHTTPServer(("127.0.0.1", 0), partial(Senyap, directory=str(HERE)))
    threading.Thread(target=pelayan.serve_forever, daemon=True).start()
    return pelayan


async def render(halaman, draf, pegun):
    pelayan = mula_pelayan()
    skala = 0.5 if draf else 1
    keluar = HERE / "out"; keluar.mkdir(exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None, args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=skala)
        pg.on("pageerror", lambda e: print("Ralat halaman:", e))
        await pg.goto(f"http://127.0.0.1:{pelayan.server_port}/{halaman}")
        await pg.wait_for_function("window.ready === true", timeout=60000)
        tempoh = await pg.evaluate("window.DURATION")
        stage = await pg.query_selector("#stage")

        async def ambil(t):
            await pg.evaluate(f"window.seek({t})")
            await pg.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
            return await stage.screenshot(type="png")

        if pegun:
            for i, t in enumerate(pegun):
                (keluar / f"pegun_{i:02d}.png").write_bytes(await ambil(t))
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(keluar / "pegun_%02d.png"), "-vf",
                            f"scale=360:-1,tile={len(pegun)}x1:padding=6", "-frames:v", "1", str(keluar / "pegun.png")], check=True)
            print("Siap:", keluar / "pegun.png")
        else:
            fps = 30
            nama = keluar / (Path(halaman).stem + ("-draf" if draf else "") + ".mp4")
            ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(fps), "-i", "-",
                                   "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart", str(nama)],
                                  stdin=subprocess.PIPE)
            for f in range(round(tempoh * fps)):
                ff.stdin.write(await ambil(f / fps))
            ff.stdin.close(); ff.wait()
            print(f"Siap: {nama} ({tempoh:.1f}s, {fps} fps)")
        await b.close()
    pelayan.shutdown()


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("halaman")
    a.add_argument("--draf", action="store_true")
    a.add_argument("--pegun", nargs="*", type=float)
    x = a.parse_args()
    asyncio.run(render(x.halaman, x.draf, x.pegun))
