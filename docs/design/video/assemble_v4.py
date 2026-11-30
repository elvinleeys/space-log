import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
SP = os.path.dirname(os.path.abspath(__file__)).replace(chr(92), "/")
os.chdir(SP)
import imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe().replace(chr(92), "/")
MUSIC = os.environ.get("SPACELOG_MUSIC", SP + "/music.mp3")
LOGO = SP + "/../logo/spacelog-logo@4x.png"
FONT_FILE = "C:/Windows/Fonts/malgunbd.ttf"
FONT_FF = "C\\:/Windows/Fonts/malgunbd.ttf"
FONT_FF_R = "C\\:/Windows/Fonts/malgun.ttf"
BLUE = (0, 102, 204)
OUT = sys.argv[1] if len(sys.argv) > 1 else "demo_v4_draft.mp4"
meta = json.load(open("scenes/meta.json", encoding="utf-8"))
os.makedirs("cards", exist_ok=True)
os.makedirs("subs", exist_ok=True)


def card_png(path, lines, size=120, small=None):
    im = Image.new("RGB", (1920, 1080), (0, 0, 0))
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype(FONT_FILE, size)
    total_h = len(lines) * int(size * 1.35)
    y = (1080 - total_h) // 2
    for line in lines:
        dot = line.endswith(".")
        body = line[:-1] if dot else line
        wb = d.textlength(body, font=font)
        wd = d.textlength(".", font=font) if dot else 0
        x = (1920 - (wb + wd)) / 2
        d.text((x, y), body, font=font, fill=(255, 255, 255))
        if dot:
            d.text((x + wb, y), ".", font=font, fill=BLUE)
        y += int(size * 1.35)
    if small:
        f2 = ImageFont.truetype(FONT_FILE, 36)
        w2 = d.textlength(small, font=f2)
        d.text(((1920 - w2) / 2, y + 40), small, font=f2, fill=(150, 150, 150))
    im.save(path)


def logo_card(path):
    im = Image.new("RGB", (1920, 1080), (0, 0, 0))
    lg = Image.open(LOGO).convert("RGBA")
    w = 760
    lg = lg.resize((w, int(lg.height * w / lg.width)))
    im.paste(lg, ((1920 - w) // 2, 330), lg)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT_FILE, 62)
    t = "기억나는 대로 꺼내 쓰는, 나만의 우주"
    wt = d.textlength(t, font=f)
    d.text(((1920 - wt - 22) / 2, 640), t, font=f, fill=(255, 255, 255))
    d.text(((1920 - wt - 22) / 2 + wt, 640), ".", font=f, fill=BLUE)
    f3 = ImageFont.truetype(FONT_FILE, 30)
    s = "웹 시안 기반 · 실제 서비스와 다를 수 있어요"
    d.text(((1920 - d.textlength(s, font=f3)) / 2, 960), s, font=f3, fill=(120, 120, 120))
    im.save(path)


card_png("cards/c_save.png", ["저장은 몇 초,"])
card_png("cards/c_org.png", ["정리는 찾을 때."])
card_png("cards/c_find.png", ["기억나는 대로 찾는다."])
card_png("cards/c_ask.png", ["찾은 기록으로,", "바로 답을 얻는다."])
card_png("cards/c_safe.png", ["그래도, 안전하게."])
card_png("cards/c_app.png", ["[자리 표시] 수집앱 장면"], size=84, small="녹화본이 준비되면 이 자리에 들어갑니다")
logo_card("cards/c_end.png")

# (kind, name, start_in_clip, length, captions[(s, e, text)])
SEQ = [
    ("clip", "v4_hook", 0.0, 10.6, [(5.8, 10.6, "기억나는 대로, 꺼낸다.")]),
    ("card", "cards/c_save.png", 0, 1.0, []),
    ("clip", "v4_save", 0.0, 8.6, [(0.4, 8.6, "아무것도 고르지 않아도, 저장.")]),
    ("card", "cards/c_app.png", 0, 1.8, []),
    ("card", "cards/c_org.png", 0, 1.0, []),
    ("clip", "v4_organize", 1.2, 11.4, [(0.2, 4.0, "분류 안 된 기록도,"), (4.0, 11.4, "필요할 때 AI와 함께 정리.")]),
    ("card", "cards/c_find.png", 0, 1.0, []),
    ("clip", "v4_find", 0.0, 13.2, [(0.3, 5.6, "시기로."), (5.6, 9.3, "메모 속 단서로."), (9.3, 13.2, "단어로.")]),
    ("card", "cards/c_ask.png", 0, 1.2, []),
    ("clip", "v4_ask", 0.0, 12.0, [(0.3, 6.0, "한 번 물으면,"), (6.0, 12.0, "근거와 함께 답해요.")]),
    ("card", "cards/c_safe.png", 0, 1.0, []),
    ("clip", "b2_fail", 0.0, 3.4, [(0.2, 3.4, "저장이 실패해도, 내용은 그대로.")]),
    ("clip", "e2_fail", 0.0, 3.4, [(0.2, 3.4, "분석이 실패해도, 기록은 그대로.")]),
    ("clip", "v4_nf", 1.8, 8.6, [(0.2, 8.6, "없는 기록은, 없다고 말해요.")]),
    ("card", "cards/c_end.png", 0, 3.0, []),
]

inputs, chains, labels = [], [], []
total = 0.0
SPEED = {"v4_hook": 1.7, "v4_save": 1.5, "v4_organize": 1.5, "v4_find": 1.6, "v4_ask": 1.5, "v4_nf": 1.5, "b2_fail": 1.4, "e2_fail": 1.4}
for i, (kind, name, start, length, caps) in enumerate(SEQ):
    if kind == "clip":
        sp = SPEED.get(name, 1.0)
        eff = length / sp
        t0 = meta[name]["t0"] + start
        inputs += ["-ss", str(t0), "-t", str(length), "-i", "scenes/" + name + ".webm"]
        vf = f"[{i}:v]fps=30,setpts=PTS/{sp},scale=1728:972:flags=lanczos,pad=1920:1080:(ow-iw)/2:0:black,setsar=1"
        for j, (s, e, txt) in enumerate(caps):
            fn = f"subs/v4_{i}_{j}.txt"
            open(fn, "w", encoding="utf-8").write(txt)
            vf += f",drawtext=fontfile='{FONT_FF}':textfile={fn}:fontsize=58:fontcolor=white:x=(w-text_w)/2:y=1000:enable='between(t,{s / sp:.2f},{min(e / sp, eff):.2f})'"
        vf += f",drawtext=fontfile='{FONT_FF_R}':text='웹 시안 기반':fontsize=22:fontcolor=0x888888:x=w-text_w-28:y=1044"
        length = eff
    else:
        inputs += ["-loop", "1", "-framerate", "30", "-t", str(length), "-i", name]
        vf = f"[{i}:v]fps=30,format=yuv420p,setsar=1"
    vf += f",fade=t=in:st=0:d=0.25,fade=t=out:st={max(length - 0.25, 0):.2f}:d=0.25,format=yuv420p[v{i}]"
    chains.append(vf)
    labels.append(f"[v{i}]")
    total += length

fc = ";".join(chains) + ";" + "".join(labels) + f"concat=n={len(SEQ)}:v=1:a=0[v]"
inputs += ["-i", MUSIC]
fc += f";[{len(SEQ)}:a]atrim=0:{total:.2f},asetpts=PTS-STARTPTS,volume=0.18,afade=t=in:d=1.2,afade=t=out:st={total - 3:.2f}:d=3[a]"
cmd = [FF, "-y", "-hide_banner", "-loglevel", "error"] + inputs + ["-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-t", f"{total:.2f}",
       "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", OUT]
print("total seconds:", round(total, 1))
r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8")
print(r.stderr[-1200:] or "ffmpeg ok")
print("size MB:", round(os.path.getsize(OUT) / 1e6, 2))
