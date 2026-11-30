import asyncio, ctypes, os, subprocess, sys, time
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
from playwright.async_api import async_playwright

ctypes.windll.shcore.SetProcessDpiAwareness(2)
U = ctypes.windll.user32
SW, SH = U.GetSystemMetrics(0), U.GetSystemMetrics(1)
S = SW / 1440.0

SP = os.path.dirname(os.path.abspath(__file__)).replace(chr(92), "/")
import imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe().replace(chr(92), "/")
NL = chr(10)
REC = os.environ.get("REC", "0") == "1"
BEAT = os.environ.get("BEAT", "A")
MEMO = "인터뷰 질문지에 쓸 것"
CLIP = "질문은 정답이 아니라 경험을 묻는다"


def pos(x, y):
    nx = int(max(0, min(SW - 1, x)) * 65535 / SW)
    ny = int(max(0, min(SH - 1, y)) * 65535 / SH)
    U.mouse_event(0x8001, nx, ny, 0, 0)


def ease(t):
    return t * t * (3 - 2 * t)


class P(ctypes.Structure):
    _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]


def cur():
    p = P()
    U.GetCursorPos(ctypes.byref(p))
    return p.x, p.y


def move_to(x1, y1, ms=800, steps=40):
    x0, y0 = cur()
    for i in range(1, steps + 1):
        t = ease(i / steps)
        pos(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)
        time.sleep(ms / 1000.0 / steps)


def down():
    U.mouse_event(0x0002, 0, 0, 0, 0)


def up():
    U.mouse_event(0x0004, 0, 0, 0, 0)


def click_at(x, y, ms=700):
    move_to(x, y, ms)
    time.sleep(0.25)
    down()
    time.sleep(0.08)
    up()


async def pages(b):
    return [pg for c in b.contexts for pg in c.pages]


async def winfo(pg):
    return await pg.evaluate("()=>({sx:screenX,sy:screenY,iw:innerWidth,ih:innerHeight})")


async def text(pg):
    return (await pg.evaluate("()=>document.body.innerText")).replace(NL, " | ")[:220]


async def center_of(pg, loc):
    bb = await loc.bounding_box()
    w = await winfo(pg)
    return (w["sx"] + bb["x"] + bb["width"] / 2) * S, (w["sy"] + bb["y"] + bb["height"] / 2) * S


async def reset_idle(app):
    for _ in range(4):
        w = await winfo(app)
        t = await text(app)
        if w["iw"] <= 100:
            return w
        if "취소" in t:
            await app.get_by_text("취소", exact=True).first.click()
        else:
            await app.keyboard.press("Escape")
        await asyncio.sleep(1.0)
    return await winfo(app)


async def astro_center(app):
    w = await winfo(app)
    return (w["sx"] + w["iw"] / 2) * S, (w["sy"] + w["ih"] / 2) * S


async def poll(app, secs, label):
    t0 = time.time()
    last = None
    while time.time() - t0 < secs:
        try:
            w = await winfo(app)
            t = await text(app)
        except Exception as e:
            t, w = "ERR " + str(e)[:40], {}
        if t != last:
            print("  [" + label + " +%.1fs]" % (time.time() - t0), w, repr(t), flush=True)
            last = t
        await asyncio.sleep(0.4)


async def drop_zip(app, path, x, y):
    cdp = await app.context.new_cdp_session(app)
    data = {"items": [], "files": [path], "dragOperationsMask": 1}
    for t in ("dragEnter", "dragOver", "drop"):
        await cdp.send("Input.dispatchDragEvent", {"type": t, "x": x, "y": y, "data": data})
        await asyncio.sleep(0.15)


async def beat_link(app):
    ax, ay = await astro_center(app)
    card = (720 * S, 405 * S)
    pos(card[0] + 330 * S, card[1] + 250 * S)
    await asyncio.sleep(1.0)
    move_to(*card, ms=900)
    await asyncio.sleep(0.5)
    down()
    await asyncio.sleep(0.15)
    move_to(card[0] + 40, card[1] + 30, ms=250, steps=12)
    move_to(ax, ay, ms=1500, steps=75)
    await asyncio.sleep(0.5)
    up()
    await asyncio.sleep(2.0)
    print(" save window:", await winfo(app), repr(await text(app)), flush=True)
    await asyncio.sleep(1.2)
    btn = app.get_by_text("저장하기", exact=True).first
    x, y = await center_of(app, btn)
    click_at(x, y, 900)
    await poll(app, 9.0, "after-save")


async def beat_memo(app):
    ax, ay = await astro_center(app)
    click_at(ax, ay, 900)
    await asyncio.sleep(1.2)
    print(" menu:", await winfo(app), repr(await text(app)), flush=True)
    item = app.get_by_text("메모", exact=True).first
    x, y = await center_of(app, item)
    click_at(x, y, 800)
    await asyncio.sleep(1.4)
    print(" memo window:", await winfo(app), repr(await text(app)), flush=True)
    inputs = await app.evaluate("()=>[...document.querySelectorAll('textarea,input')].map(e=>e.tagName+':'+(e.placeholder||''))")
    print(" inputs:", inputs, flush=True)
    ta = app.locator("textarea, input[type=text]").first
    x, y = await center_of(app, ta)
    click_at(x, y, 700)
    await app.keyboard.type(MEMO, delay=90)
    await asyncio.sleep(1.0)
    btn = app.get_by_text("저장하기", exact=True).first
    x, y = await center_of(app, btn)
    click_at(x, y, 800)
    await poll(app, 9.0, "after-memo-save")


async def beat_clip(app):
    subprocess.run(["powershell", "-NoProfile", "-Command", "Set-Clipboard -Value '" + CLIP + "'"], check=True)
    ax, ay = await astro_center(app)
    click_at(ax, ay, 900)
    await asyncio.sleep(1.2)
    item = app.get_by_text("클립보드 붙여넣기", exact=True).first
    x, y = await center_of(app, item)
    click_at(x, y, 800)
    await asyncio.sleep(2.0)
    print(" clip window:", await winfo(app), repr(await text(app)), flush=True)
    await asyncio.sleep(1.2)
    btn = app.get_by_text("저장하기", exact=True).first
    x, y = await center_of(app, btn)
    click_at(x, y, 800)
    await poll(app, 9.0, "after-clip-save")


async def beat_zip(app):
    ax, ay = await astro_center(app)
    w = await winfo(app)
    await drop_zip(app, SP.replace("/", chr(92)) + chr(92) + "fake" + chr(92) + "archive.zip", w["iw"] / 2, w["ih"] / 2)
    await poll(app, 7.0, "after-zip")


async def main():
    print("metrics:", SW, SH, "scale", S, "beat", BEAT, "rec", REC, flush=True)
    rec = None
    async with async_playwright() as p:
        b = await p.chromium.connect_over_cdp("http://127.0.0.1:9333")
        app = (await pages(b))[0]
        print("reset ->", await reset_idle(app), flush=True)
        if REC:
            out = SP + "/scenes/app_" + BEAT + ".mp4"
            rec = subprocess.Popen([FF, "-y", "-hide_banner", "-loglevel", "error", "-f", "gdigrab", "-framerate", "30", "-draw_mouse", "1",
                                    "-offset_x", "0", "-offset_y", "0", "-video_size", "%dx%d" % (SW, SH), "-i", "desktop",
                                    "-vf", "scale=1920:1200", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "20", "-pix_fmt", "yuv420p", out],
                                   stdin=subprocess.PIPE)
            await asyncio.sleep(1.2)
        fn = {"A": beat_link, "B": beat_memo, "C": beat_clip, "D": beat_zip}[BEAT]
        try:
            await fn(app)
        finally:
            await asyncio.sleep(1.2)
            if rec is not None:
                rec.stdin.write(b"q")
                rec.stdin.flush()
                rec.wait(timeout=40)
                print("recorded", out, flush=True)
        await b.close()


asyncio.run(main())
