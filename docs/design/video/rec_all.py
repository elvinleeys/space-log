import asyncio, json, os, shutil, sys, time
from playwright.async_api import async_playwright
SP = os.path.dirname(os.path.abspath(__file__)).replace("\\","/")
BASE = "http://127.0.0.1:8123/spacelog-prototype.html"
FILE = SP + "/fake/회의-메모.csv"
CURSOR_JS = """(() => { if (document.getElementById('__cur')) return;
  const c=document.createElement('div'); c.id='__cur';
  c.style.cssText='position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px)';
  c.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7 19 3-8 8-3z" fill="#fff" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  document.documentElement.appendChild(c);
  addEventListener('mousemove', e=>{c.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';}, true); })();"""
HIDE_JS = """setInterval(()=>{ for (const e of document.querySelectorAll('*')) { if (e.children.length<4 && (e.textContent||'').trim().startsWith('Tweaks')) { let n=e; while(n && n!==document.body){ if(getComputedStyle(n).position==='fixed'){ n.style.display='none'; break;} n=n.parentElement; } } } }, 250);"""
async def mv(pg,x,y,steps=28): await pg.mouse.move(x,y,steps=steps)
async def click_loc(pg, loc, wait_after=0.4):
    box = await loc.bounding_box()
    await mv(pg, box["x"]+box["width"]/2, box["y"]+box["height"]/2); await pg.wait_for_timeout(350)
    await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(int(wait_after*1000))
async def hover_loc(pg, loc):
    box = await loc.bounding_box(); await mv(pg, box["x"]+box["width"]/2, box["y"]+box["height"]/2)

async def s_intro(pg):
    await mv(pg, 900, 300, 1); await mv(pg, 780, 430, 60); await pg.wait_for_timeout(3500)
async def s_add(pg):
    await pg.wait_for_timeout(800)
    await click_loc(pg, pg.get_by_text("기록 넣기").first, 1.2)
    await mv(pg, 720, 400); await pg.wait_for_timeout(900)
    await pg.set_input_files("input[type=file]", FILE); await pg.wait_for_timeout(1800)
    t = pg.get_by_placeholder("제목 (비우면"); await click_loc(pg, t, 0.2); await pg.keyboard.type("스프린트 회의 메모", delay=110); await pg.wait_for_timeout(400)
    m = pg.get_by_placeholder("이 파일에 대한 메모"); await click_loc(pg, m, 0.2); await pg.keyboard.type("다음 스프린트 우선순위", delay=100); await pg.wait_for_timeout(1400)
    await click_loc(pg, pg.get_by_role("button", name="넣기", exact=True).last, 2.2)
    await click_loc(pg, pg.get_by_text("바로 보러가기").first, 3.2)
async def s_browse(pg):
    await pg.wait_for_timeout(1200)
    await click_loc(pg, pg.get_by_text("List", exact=True).first, 2.5)
    await click_loc(pg, pg.get_by_text("이번 달", exact=True).first, 2.5)
    s = pg.get_by_placeholder("제목, 출처, 메모로 찾기"); await click_loc(pg, s, 0.2); await pg.keyboard.type("회의", delay=140); await pg.wait_for_timeout(2600)
    await pg.keyboard.press("Escape"); await pg.wait_for_timeout(500)
    await click_loc(pg, pg.get_by_text("Space", exact=True).first, 3.2)
async def s_detail(pg):
    await pg.wait_for_timeout(800)
    s = pg.get_by_placeholder("제목, 출처, 메모로 찾기"); await click_loc(pg, s, 0.2); await pg.keyboard.type("스프린트", delay=130); await pg.wait_for_timeout(1300)
    await pg.keyboard.press("Enter"); await pg.wait_for_timeout(2600)
    await click_loc(pg, pg.get_by_text("AI 분석하기").first, 0.5); await pg.wait_for_timeout(5500)
async def s_e4(pg):
    await pg.wait_for_timeout(1500); await hover_loc(pg, pg.get_by_text("다시 시도").first); await pg.wait_for_timeout(3500)
async def s_e6(pg):
    await pg.wait_for_timeout(1200); await hover_loc(pg, pg.get_by_text("다시 시도").first); await pg.wait_for_timeout(3800)
async def chat(pg, q, wait):
    await pg.wait_for_timeout(800)
    await click_loc(pg, pg.get_by_text("물어보기").last, 1.4)
    ta = pg.get_by_placeholder("기록이나 사용법을 물어보세요"); await click_loc(pg, ta, 0.2)
    await pg.keyboard.type(q, delay=85); await pg.wait_for_timeout(500); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(wait)
async def s_chat_ok(pg): await chat(pg, "스프린트 회의 캡처 어디 있었지", 6500)
async def s_chat_nf(pg): await chat(pg, "점심 메뉴 기록 어디 있었지", 6500)

SCENES = {
 "s0_intro": ("", s_intro), "b1_add": ("", s_add), "d1_browse": ("", s_browse), "e1_detail": ("", s_detail),
 "e2_fail": ("?slstate=E4", s_e4), "b2_fail": ("?slstate=E6", s_e6),
 "f1_chat": ("", s_chat_ok), "f2_chat": ("", s_chat_nf),
}
async def run(names):
    meta = json.load(open(SP+"/scenes/meta.json")) if os.path.exists(SP+"/scenes/meta.json") else {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name in names:
            q, fn = SCENES[name]; tmp = SP+"/scenes/_tmp_"+name; shutil.rmtree(tmp, ignore_errors=True)
            ctx = await b.new_context(viewport={"width":1440,"height":810}, record_video_dir=tmp, record_video_size={"width":1440,"height":810})
            pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:100]))
            t_start = time.time()
            await pg.goto(BASE+q, wait_until="load", timeout=120000)
            await pg.wait_for_timeout(5500 if not q else 7000)
            await pg.evaluate(HIDE_JS); await pg.evaluate(CURSOR_JS); await pg.wait_for_timeout(400)
            t0 = time.time()-t_start
            await fn(pg)
            await pg.wait_for_timeout(400)
            dur = time.time()-t_start-t0
            vp = await pg.video.path(); await ctx.close()
            dst = SP+"/scenes/"+name+".webm"; shutil.move(vp, dst); shutil.rmtree(tmp, ignore_errors=True)
            meta[name] = {"t0": round(t0,2), "dur": round(dur,2), "errors": errs}
            print(name, meta[name], flush=True)
            json.dump(meta, open(SP+"/scenes/meta.json","w"), ensure_ascii=False, indent=1)
        await b.close()
asyncio.run(run(sys.argv[1:] or list(SCENES)))
