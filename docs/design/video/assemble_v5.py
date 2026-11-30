import json, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
SP = os.path.dirname(os.path.abspath(__file__)).replace(chr(92), "/")
os.chdir(SP)
import imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe().replace(chr(92), "/")
MUSIC = os.environ.get("SPACELOG_MUSIC", SP + "/music.mp3")
APP_DIR = SP + "/app-clips"
FONT_FILE = "C:/Windows/Fonts/malgunbd.ttf"
FONT_FF = "C\\:/Windows/Fonts/malgunbd.ttf"
FONT_FF_R = "C\\:/Windows/Fonts/malgun.ttf"
BLUE = (0, 102, 204)
OUT = sys.argv[1] if len(sys.argv) > 1 else "demo_v5_draft.mp4"
meta = json.load(open("scenes/meta.json", encoding="utf-8"))
os.makedirs("cards", exist_ok=True)
os.makedirs("subs", exist_ok=True)
os.makedirs(APP_DIR, exist_ok=True)


def card_png(path, lines, size=120, small=None):
    im = Image.new("RGB", (1920, 1080), (0, 0, 0))
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype(FONT_FILE, size)
    lh = int(size * 1.35)
    y = (1080 - len(lines) * lh) // 2
    for line in lines:
        dot = line.endswith(".")
        body = line[:-1] if dot else line
        wb = d.textlength(body, font=font)
        wd = d.textlength(".", font=font) if dot else 0
        x = (1920 - (wb + wd)) / 2
        d.text((x, y), body, font=font, fill=(255, 255, 255))
        if dot:
            d.text((x + wb, y), ".", font=font, fill=BLUE)
        y += lh
    if small:
        f2 = ImageFont.truetype(FONT_FILE, 34)
        d.text(((1920 - d.textlength(small, font=f2)) / 2, y + 40), small, font=f2, fill=(150, 150, 150))
    im.save(path)


def probe_duration(path):
    r = subprocess.run([FF, "-hide_banner", "-i", path], capture_output=True, text=True, encoding="utf-8", errors="replace")
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r.stderr)
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else 0.0


card_png("cards/v5_open.png", ["수업이 끝난 뒤,", "더 찾아보고 싶어서"])
card_png("cards/v5_jump.png", ["며칠 뒤,", "과제를 하다가"])
card_png("cards/c_safe.png", ["그래도, 안전하게."])
if not os.path.exists("cards/c_end.png"):
    sys.exit("먼저 python assemble_v4.py 를 한 번 실행해 클로징 카드(cards/c_end.png)를 만드세요")
APP = [
    ("app-1-link", "1. 링크 저장", "마음에 드는 영상을, 우주인에게", 2.0, 16.0, 1.4, True),
    ("app-2-clip", "2. 문장 붙여넣기", "마음에 든 문장도 그대로", 2.0, 12.0, 1.4, False),
    ("app-3-memo", "3. 메모 한 줄", "이유는 한 줄만", 2.0, 12.0, 1.4, True),
    ("app-4-error", "4. 지원 안 되는 파일", "안 되는 건 바로 알려 줘요", 1.5, 8.0, 1.3, True),
]
for stem, label, _, _, _, _, req in APP:
    card_png("cards/ph_" + stem + ".png", ["[촬영 대기]", label], size=84, small="app-clips 폴더에 " + stem + ".mp4 를 넣으면 이 자리에 들어가요")

# 오프닝·'며칠 뒤'는 render_open.py 가 만든 영상(scenes/v6_*.mp4)이 있으면 그것을 쓰고, 없으면 예전 글자 카드로 대신한다
OPEN_MP4, JUMP_MP4 = "scenes/v6_open.mp4", "scenes/v6_jump.mp4"
SEQ = [("intro", OPEN_MP4, 9.0, [], 1.0) if os.path.exists(OPEN_MP4) else ("card", "cards/v5_open.png", 3.0, [], 1.0)]
for stem, label, cap, start, maxlen, speed, req in APP:
    path = APP_DIR + "/" + stem + ".mp4"
    if os.path.exists(path):
        dur = probe_duration(path)
        length = min(maxlen, max(dur - start, 1.0))
        SEQ.append(("user", path, length, [(0.3, length, cap)], speed, start))
        print("  사용:", stem, "길이", round(dur, 1), "초 중", round(length, 1), "초,", speed, "배속")
    elif req:
        SEQ.append(("card", "cards/ph_" + stem + ".png", 2.4, [], 1.0))
        print("  자리 표시:", stem)
    else:
        print("  건너뜀(선택):", stem)
SEQ += [
    ("intro", JUMP_MP4, 2.0, [], 1.0) if os.path.exists(JUMP_MP4) else ("card", "cards/v5_jump.png", 2.0, [], 1.0),
    ("clip", "v4_organize", 11.4, [(0.2, 4.0, "분류 안 된 기록도,"), (4.0, 11.4, "필요할 때 AI와 함께 정리.")], 1.5, 1.2),
    ("clip", "v5_find", 11.2, [(0.3, 5.6, "시기로."), (5.6, 11.2, "단어로.")], 1.5, 0.0),
    ("clip", "v5_ask", 11.0, [(0.3, 6.0, "기억 안 나도,"), (6.0, 11.0, "물어보면 그 영상이 나와요.")], 1.4, 0.0),
    ("card", "cards/c_safe.png", 1.0, [], 1.0),
    ("clip", "b2_fail", 3.4, [(0.2, 3.4, "저장이 실패해도, 내용은 그대로.")], 1.4, 0.0),
    ("clip", "e2_fail", 3.4, [(0.2, 3.4, "분석이 실패해도, 기록은 그대로.")], 1.4, 0.0),
    ("card", "cards/c_end.png", 3.0, [], 1.0),
]

inputs, chains, labels = [], [], []
total = 0.0
for i, item in enumerate(SEQ):
    kind = item[0]
    if kind in ("clip", "user"):
        if kind == "clip":
            _, name, length, caps, sp, start = item
            t0 = meta[name]["t0"] + start
            src = "scenes/" + name + ".webm"
            scale = "scale=1728:972:flags=lanczos"
        else:
            _, src, length, caps, sp, start = item
            t0 = start
            scale = "scale=1728:972:force_original_aspect_ratio=decrease:flags=lanczos"
        eff = length / sp
        inputs += ["-ss", str(t0), "-t", str(length), "-i", src]
        vf = f"[{i}:v]fps=30,setpts=PTS/{sp},{scale},pad=1920:1080:(ow-iw)/2:0:black,setsar=1"
        for j, (s, e, txt) in enumerate(caps):
            fn = f"subs/v5_{i}_{j}.txt"
            open(fn, "w", encoding="utf-8").write(txt)
            vf += f",drawtext=fontfile='{FONT_FF}':textfile={fn}:fontsize=58:fontcolor=white:x=(w-text_w)/2:y=1000:enable='between(t,{s / sp:.2f},{min(e / sp, eff):.2f})'"
        label = "웹 시안 기반" if kind == "clip" else "수집앱"
        vf += f",drawtext=fontfile='{FONT_FF_R}':text='{label}':fontsize=22:fontcolor=0x888888:x=w-text_w-28:y=1044"
        length = eff
    elif kind == "intro":
        _, path, length, caps, sp = item
        inputs += ["-t", str(length), "-i", path]
        vf = f"[{i}:v]fps=30,format=yuv420p,setsar=1"
    else:
        _, path, length, caps, sp = item
        inputs += ["-loop", "1", "-framerate", "30", "-t", str(length), "-i", path]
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
print("총 길이(초):", round(total, 1))
r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8")
print(r.stderr[-1500:] or "ffmpeg ok")
print("size MB:", round(os.path.getsize(OUT) / 1e6, 2))
