"""Space 보기에 쓰는 그림을 원본(docs/design/assets)에서 웹용으로 줄여 만든다.

실행 (저장소 맨 위에서. Pillow가 있는 파이썬이면 된다, 가공 서버 가상환경에 있다):
    apps/worker/.venv/bin/python apps/web/scripts/space-images.py

디자인팀이 원본을 바꾸면 다시 돌린다. 크기를 바꾸려면 아래 숫자만 고친다.
"""

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageStat

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / "docs/design/assets"
OUT = ROOT / "apps/web/public/space"

PLANET = 512  # 3D용 긴 쪽 (화면에서는 공 256px로 그린다)
THUMB = 160  # 썸네일용 긴 쪽 (20~36px 칸. 고리는 칸보다 2배 넓게 그려진다)
ASTRONAUT = 384  # 우주인 가로
QUALITY = 82


def ball_box(w: int, h: int) -> tuple[int, int, int, int]:
    """기본 행성 사진에서 공으로 쓰는 정사각형 자리 (시안 값: 가로의 1/2.3, 49% 62% 위치)."""
    side = w / 2.3
    x = w * 0.637 / 2.3
    y = max(0.0, (1 - w / (2.3 * h)) * 0.62 * h)
    return round(x), round(y), round(x + side), round(y + side)


def fit(im: Image.Image, long_side: int) -> Image.Image:
    scale = long_side / max(im.size)
    if scale >= 1:
        return im
    return im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)


def save(im: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "WEBP", quality=QUALITY, method=6)


def check_ball(src: Image.Image, made: Image.Image, name: str) -> float:
    """미리 자른 그림이 예전 방식(원본에서 256px 공으로 자르기)과 같은 자리인지 본다."""
    old = src.crop(ball_box(*src.size)).resize((256, 256), Image.LANCZOS).convert("RGB")
    new = made.resize((256, 256), Image.LANCZOS).convert("RGB")
    mask = Image.new("L", (256, 256), 0)
    ImageDraw.Draw(mask).ellipse((1, 1, 255, 255), fill=255)
    diff = ImageStat.Stat(ImageChops.difference(old, new), mask).mean
    worst = max(diff)
    # 0~255 중 평균 차이. 압축 때문에 조금 다르지만, 자리가 어긋나면 크게 벌어진다
    assert worst < 6, f"{name}: 자른 자리가 예전과 다르다 (평균 차이 {worst:.1f})"
    return worst


def main() -> None:
    names = sorted(p.stem for p in (OUT / "planets").glob("planet-*.webp"))
    worst = 0.0
    for name in names:
        src = Image.open(SRC / "planets" / f"{name}.png").convert("RGBA")
        if name.startswith("planet-basic-"):
            big = src.crop(ball_box(*src.size)).resize((PLANET, PLANET), Image.LANCZOS)
            worst = max(worst, check_ball(src, big, name))
        else:
            big = fit(src, PLANET)
        save(big, OUT / "planets" / f"{name}.webp")
        save(fit(big, THUMB), OUT / "planets/thumb" / f"{name}.webp")

    for path in sorted((OUT / "characters").glob("astronaut-*.webp")):
        src = Image.open(SRC / "characters" / f"{path.stem}.png").convert("RGBA")
        # 엔진이 쓰는 비율(1199:1312)로 맞춘 384×420
        save(src.resize((ASTRONAUT, round(ASTRONAUT * 1312 / 1199)), Image.LANCZOS), path)

    print(f"행성 {len(names)}장 (기본 행성 자리 차이 최대 {worst:.2f}/255), 우주인 완료")


if __name__ == "__main__":
    main()
