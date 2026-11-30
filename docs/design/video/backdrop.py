import asyncio, os, sys, time
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
from playwright.async_api import async_playwright

SP = os.path.dirname(os.path.abspath(__file__)).replace(chr(92), "/")
FLAG = SP + "/stop_backdrop.flag"
URL = "https://www.youtube.com/watch?v=Ep9yITjlKVE"

HTML = """<!doctype html><meta charset="utf-8"><title>backdrop</title>
<style>
  html,body{margin:0;height:100%;background:#000;overflow:hidden;font-family:'Malgun Gothic',sans-serif;cursor:default}
  canvas{position:fixed;inset:0}
  #card{position:fixed;left:360px;top:330px;width:720px;height:150px;border-radius:22px;border:1px solid rgba(255,255,255,.18);
        background:rgba(255,255,255,.07);display:flex;align-items:center;gap:22px;padding:0 30px;box-sizing:border-box;
        color:#fff;text-decoration:none;user-select:none}
  #card .ic{width:64px;height:64px;border-radius:16px;background:#0066cc;display:flex;align-items:center;justify-content:center;font-size:32px;flex:none}
  #card small{display:block;color:rgba(255,255,255,.55);font-size:18px;margin-bottom:8px}
  #card b{font-size:25px;line-height:1.35;font-weight:700}
</style>
<canvas id="c"></canvas>
<a id="card" href="__URL__" draggable="true" onclick="event.preventDefault()"><div class="ic">&#9654;</div><div><small>youtube.com</small><b>사용자가 원하는 것을 파악하기 위한 질문법은 따로 있다?!</b></div></a>
<script>
  const c=document.getElementById('c'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;
  for(let i=0;i<220;i++){x.fillStyle='rgba(255,255,255,'+(0.15+Math.random()*0.7)+')';x.beginPath();x.arc(Math.random()*c.width,Math.random()*c.height,Math.random()*1.6+.3,0,7);x.fill()}
</script>""".replace("__URL__", URL)


MAX_SECONDS = 420


def make_topmost():
    import ctypes
    from ctypes import wintypes
    ctypes.windll.shcore.SetProcessDpiAwareness(2)
    U = ctypes.windll.user32
    U.SetWindowPos.argtypes = [wintypes.HWND, wintypes.HWND, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, wintypes.UINT]
    U.SetWindowPos.restype = wintypes.BOOL
    found = []
    Enum = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

    def cb(hwnd, lp):
        n = U.GetWindowTextLengthW(hwnd)
        if n:
            t = ctypes.create_unicode_buffer(n + 1)
            U.GetWindowTextW(hwnd, t, n + 1)
            r = wintypes.RECT()
            U.GetWindowRect(hwnd, ctypes.byref(r))
            if "backdrop" in t.value and U.IsWindowVisible(hwnd) and r.right - r.left > 1000:
                found.append(hwnd)
        return True

    U.EnumWindows(Enum(cb), 0)
    ok = [bool(U.SetWindowPos(wintypes.HWND(h), wintypes.HWND(-1), 0, 0, 0, 0, 0x0003)) for h in found]
    return ok


async def main():
    if os.path.exists(FLAG):
        os.remove(FLAG)
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=False, args=["--kiosk", "--window-position=0,0", "--window-size=1440,900", "--disable-infobars", "--no-first-run"])
        ctx = await b.new_context(no_viewport=True)
        pg = await ctx.new_page()
        await pg.set_content(HTML)
        cdp = await ctx.new_cdp_session(pg)
        win = await cdp.send("Browser.getWindowForTarget")
        await cdp.send("Browser.setWindowBounds", {"windowId": win["windowId"], "bounds": {"windowState": "fullscreen"}})
        await asyncio.sleep(1.5)
        print("backdrop up, inner:", await pg.evaluate("()=>[innerWidth,innerHeight]"), flush=True)
        print("topmost:", make_topmost(), flush=True)
        t_start = time.time()
        while not os.path.exists(FLAG) and time.time() - t_start < MAX_SECONDS:  # 안전장치: 정해진 시간 뒤 스스로 닫는다
            await asyncio.sleep(0.5)
        await b.close()
        print("backdrop closed", flush=True)


asyncio.run(main())
