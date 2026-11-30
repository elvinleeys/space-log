// 물어보기 버튼 끌어 옮기기 (시안 '챗봇 버튼' 끌기, 화면정의서 F-18)

export interface Offset {
  x: number;
  y: number;
}
interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** 이 기기에 기억하는 자리 (제자리에서 옮긴 만큼) */
export const ASK_POS_KEY = 'spacelog:ask-pos';
/** 이보다 적게 움직이면 끈 것이 아니라 누른 것 */
export const DRAG_THRESHOLD = 5;
/** 화면 가장자리에서 이만큼 안쪽까지만 */
const EDGE = 8;

export const isDrag = (dx: number, dy: number) =>
  Math.hypot(dx, dy) >= DRAG_THRESHOLD;

/**
 * 옮긴 만큼(offset)을 화면 안(가장자리 8px 안쪽)으로 줄인다. home은 제자리(옮기기 전)의 버튼 사각형
 */
export function clampOffset(
  offset: Offset,
  home: Box,
  view: { width: number; height: number },
): Offset {
  const clamp = (v: number, lo: number, hi: number) =>
    Math.round(Math.min(Math.max(v, lo), Math.max(lo, hi)));
  return {
    x: clamp(offset.x, EDGE - home.left, view.width - EDGE - home.right),
    y: clamp(offset.y, EDGE - home.top, view.height - EDGE - home.bottom),
  };
}

/** 기억한 자리 읽기. 모양이 이상하거나 지금 화면 밖이면 제자리(null) */
export function restoreOffset(
  raw: string | null,
  home: Box,
  view: { width: number; height: number },
): Offset | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Offset>;
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y)) return null;
    const o = { x: v.x as number, y: v.y as number };
    const c = clampOffset(o, home, view);
    return c.x === Math.round(o.x) && c.y === Math.round(o.y) ? c : null;
  } catch {
    return null;
  }
}
