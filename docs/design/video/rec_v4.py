import asyncio, json, os, shutil, sys, time
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
from playwright.async_api import async_playwright

SP = os.path.dirname(os.path.abspath(__file__)).replace(chr(92), "/")
BASE = "http://127.0.0.1:8123/spacelog-prototype.html"
FILE = SP + "/fake/온보딩-리서치.csv"
NL = chr(10)

CURSOR_JS = """(() => { if (document.getElementById('__cur')) return;
  const c=document.createElement('div'); c.id='__cur';
  c.style.cssText='position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px)';
  c.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7 19 3-8 8-3z" fill="#fff" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  document.documentElement.appendChild(c);
  addEventListener('mousemove', e=>{c.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';}, true); })();"""
HIDE_JS = """setInterval(()=>{ for (const e of document.querySelectorAll('*')) { if (e.children.length<4 && (e.textContent||'').trim().startsWith('Tweaks')) { let n=e; while(n && n!==document.body){ if(getComputedStyle(n).position==='fixed'){ n.style.display='none'; break;} n=n.parentElement; } } } }, 250);"""


async def mv(pg, x, y, steps=24):
    await pg.mouse.move(x, y, steps=steps)


async def click_box(pg, box, wait=0.4):
    await mv(pg, box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    await pg.wait_for_timeout(300)
    await pg.mouse.down()
    await pg.mouse.up()
    await pg.wait_for_timeout(int(wait * 1000))


async def click_loc(pg, loc, wait=0.4):
    await click_box(pg, await loc.bounding_box(), wait)


async def vis(pg, text, exact=False):
    return pg.locator("text=" + text + " >> visible=true").first


async def chat_open(pg):
    await click_loc(pg, pg.get_by_text("물어보기").last, 1.2)


async def chat_ask(pg, q, wait):
    ta = pg.get_by_placeholder("기록이나 사용법을 물어보세요")
    await click_loc(pg, ta, 0.2)
    await pg.keyboard.type(q, delay=60)
    await pg.wait_for_timeout(400)
    await pg.keyboard.press("Enter")
    await pg.wait_for_timeout(wait)


async def s_hook(pg):
    await pg.wait_for_timeout(500)
    await chat_open(pg)
    await chat_ask(pg, "지난주에 본 온보딩 자료 어디 있었지", 4200)


async def s_save(pg):
    await pg.wait_for_timeout(600)
    await click_loc(pg, pg.get_by_text("기록 넣기").first, 1.0)
    await mv(pg, 720, 400)
    await pg.wait_for_timeout(500)
    await pg.set_input_files("input[type=file]", FILE)
    await pg.wait_for_timeout(2300)
    await click_loc(pg, pg.get_by_role("button", name="넣기", exact=True).last, 2.6)


async def s_organize(pg):
    await pg.wait_for_timeout(500)
    await click_loc(pg, pg.get_by_text("List", exact=True).first, 1.4)
    grp = await vis(pg, "분류 안 된 기록")
    gbox = await grp.bounding_box()
    await mv(pg, gbox["x"] + gbox["width"] / 2, gbox["y"] + gbox["height"] / 2)
    await pg.wait_for_timeout(300)
    await grp.click()
    await pg.wait_for_timeout(1700)
    await pg.mouse.move(1379, 186, steps=20)
    await pg.wait_for_timeout(250)
    await pg.mouse.down()
    await pg.mouse.up()
    await pg.wait_for_timeout(1300)
    btn = pg.locator("text=AI 추천 >> visible=true").last
    btn_box = await btn.bounding_box()
    await click_box(pg, btn_box, 1.6)
    badges = pg.locator("text=AI 추천 >> visible=true")
    cnt = await badges.count()
    badge = None
    for i in range(cnt):
        bb = await badges.nth(i).bounding_box()
        if bb and bb["y"] < btn_box["y"] - 20:
            badge = bb
    if badge:
        await mv(pg, badge["x"] - 120, badge["y"] + badge["height"] / 2)
        await pg.wait_for_timeout(500)
        await pg.mouse.down()
        await pg.mouse.up()
    await pg.wait_for_timeout(2200)


async def s_find(pg):
    await pg.wait_for_timeout(400)
    await click_loc(pg, pg.get_by_text("List", exact=True).first, 1.0)
    await click_loc(pg, pg.get_by_text("이번 주", exact=True).first, 1.8)
    await click_loc(pg, pg.get_by_text("전체", exact=True).first, 1.0)
    s = pg.get_by_placeholder("제목, 출처, 메모로 찾기")
    await click_loc(pg, s, 0.2)
    await pg.keyboard.type("우선순위", delay=110)
    await pg.wait_for_timeout(2600)
    await s.fill("")
    await pg.wait_for_timeout(300)
    await pg.keyboard.type("온보딩", delay=110)
    await pg.wait_for_timeout(2600)


async def s_ask(pg):
    await pg.wait_for_timeout(500)
    await chat_open(pg)
    await click_loc(pg, pg.get_by_text("이번 주 기록 정리해줘").first, 5.2)
    await pg.mouse.move(720, 450, steps=10)
    await pg.mouse.wheel(0, 700)
    await pg.wait_for_timeout(2600)


async def s_nf(pg):
    await pg.wait_for_timeout(500)
    await chat_open(pg)
    await chat_ask(pg, "점심 메뉴 기록 어디 있었지", 5000)


async def s_find5(pg):
    await pg.wait_for_timeout(400)
    await click_loc(pg, pg.get_by_text("List", exact=True).first, 1.0)
    await click_loc(pg, pg.get_by_text("이번 주", exact=True).first, 1.8)
    await click_loc(pg, pg.get_by_text("전체", exact=True).first, 1.0)
    s = pg.get_by_placeholder("제목, 출처, 메모로 찾기")
    await click_loc(pg, s, 0.2)
    await pg.keyboard.type("영상", delay=170)
    await pg.wait_for_timeout(3200)


async def s_ask5(pg):
    await pg.wait_for_timeout(500)
    await chat_open(pg)
    await chat_ask(pg, "영상 어디 있었지", 5600)


SCENES = {
    "v5_find": ("", s_find5), "v5_ask": ("", s_ask5),
    "v4_hook": ("", s_hook), "v4_save": ("", s_save), "v4_organize": ("", s_organize),
    "v4_find": ("", s_find), "v4_ask": ("", s_ask), "v4_nf": ("", s_nf),
}


async def run(names):
    meta_path = SP + "/scenes/meta.json"
    meta = json.load(open(meta_path, encoding="utf-8")) if os.path.exists(meta_path) else {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name in names:
            q, fn = SCENES[name]
            tmp = SP + "/scenes/_tmp_" + name
            shutil.rmtree(tmp, ignore_errors=True)
            ctx = await b.new_context(viewport={"width": 1440, "height": 810}, record_video_dir=tmp, record_video_size={"width": 1440, "height": 810})
            pg = await ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:80]))
            t_start = time.time()
            await pg.goto(BASE + q, wait_until="load", timeout=120000)
            await pg.wait_for_timeout(5500)
            await pg.evaluate(HIDE_JS)
            await pg.evaluate(CURSOR_JS)
            await pg.wait_for_timeout(400)
            t0 = time.time() - t_start
            pg.set_default_timeout(9000)
            try:
                await asyncio.wait_for(fn(pg), 70)
            except Exception as e:
                errs.append("SCENE_ERR " + type(e).__name__ + " " + str(e)[:160])
                try:
                    await pg.screenshot(path=SP + "/shots/err_" + name + ".png")
                except Exception:
                    pass
            await pg.wait_for_timeout(400)
            dur = time.time() - t_start - t0
            vp = await pg.video.path()
            await ctx.close()
            dst = SP + "/scenes/" + name + ".webm"
            shutil.move(vp, dst)
            shutil.rmtree(tmp, ignore_errors=True)
            meta[name] = {"t0": round(t0, 2), "dur": round(dur, 2), "errors": errs}
            print(name, meta[name], flush=True)
            json.dump(meta, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        await b.close()


open(SP + "/fake/온보딩-리서치.csv", "w", encoding="utf-8").write("item,note" + NL + "onboarding,research" + NL)
asyncio.run(run(sys.argv[1:] or list(SCENES)))
