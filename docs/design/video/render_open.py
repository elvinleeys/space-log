"""오프닝 장면 렌더링: open_swarm.html 을 프레임마다 그려서 mp4 로 만든다.

  python render_open.py open            -> scenes/v6_open.mp4  (9초, 기록 카드가 행성으로 날아드는 오프닝)
  python render_open.py jump            -> scenes/v6_jump.mp4  (2초, '며칠 뒤' 장면)
  python render_open.py open 3.2        -> 3.2초 시점 사진 한 장만 scenes/preview_open_3.2.png 로 저장 (확인용)

실시간 녹화가 아니라 시간(t)을 정해 한 장씩 찍으므로 컴퓨터가 느려도 끊기지 않는다.
"""
import asyncio, os, subprocess, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
from playwright.async_api import async_playwright
import imageio_ffmpeg

HERE = Path(__file__).resolve().parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
FPS = 30
MODE = sys.argv[1] if len(sys.argv) > 1 else "open"
PREVIEW = float(sys.argv[2]) if len(sys.argv) > 2 else None
(HERE / "scenes").mkdir(exist_ok=True)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-gpu-vsync", "--allow-file-access-from-files"])
        pg = await b.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        pg.on("pageerror", lambda e: print("페이지 오류:", e))
        pg.on("console", lambda m: print("콘솔:", m.text) if m.type == "error" else None)
        await pg.goto((HERE / "open_swarm.html").as_uri() + "#" + MODE)
        await pg.evaluate("setup()")
        dur = await pg.evaluate("DUR")
        if PREVIEW is not None:
            await pg.evaluate(f"frame({PREVIEW})")
            out = HERE / "scenes" / f"preview_{MODE}_{PREVIEW}.png"
            await pg.locator("#c").screenshot(path=str(out))
            print("저장:", out)
            await b.close()
            return
        out = HERE / "scenes" / f"v6_{MODE}.mp4"
        ff = subprocess.Popen(
            [FF, "-y", "-hide_banner", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
             "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", str(out)],
            stdin=subprocess.PIPE,
        )
        total = int(dur * FPS)
        for i in range(total):
            await pg.evaluate(f"frame({i / FPS})")
            ff.stdin.write(await pg.locator("#c").screenshot(type="jpeg", quality=94))
            if i % 30 == 0:
                print(f"  {i}/{total} 프레임", flush=True)
        ff.stdin.close()
        ff.wait()
        await b.close()
        print("완료:", out, round(out.stat().st_size / 1e6, 2), "MB")


asyncio.run(main())
