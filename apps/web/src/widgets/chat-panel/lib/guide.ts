import type { ChatAction } from '@space-log/shared';

/** 바로가기마다 길잡이가 찾아갈 버튼 (`data-guide` 값). 설정은 챗봇 안이라 날지 않는다 */
export const GUIDE_TARGET: Record<ChatAction, string | null> = {
  add: 'add',
  unsorted: null,
  search: 'search',
  week: 'period',
  all: 'period',
  space: 'space',
  settings: null,
};

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const inside = (x: number, y: number, b: Box) =>
  x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;

/**
 * 길잡이 자리 (시안 locate): 버튼 가운데 x, 버튼 위 30px. 위가 화면 위쪽 76px 안이면 버튼 아래 30px.
 * 우리 화면은 '기록 넣기'가 챗봇 창 바로 아래라 위 자리가 창에 덮이므로, 덮이면 아래 → 왼쪽 → 오른쪽 30px 순으로 찾는다.
 * 버튼 가운데가 챗봇 창에 가려지거나 크기가 없으면(숨은 버튼) 날지 않는다 (null)
 */
export function guideSpot(
  target: Box,
  panel: Box | null,
  view: { width: number; height: number },
): { x: number; y: number } | null {
  if (target.right - target.left <= 0 || target.bottom - target.top <= 0)
    return null;
  const x = (target.left + target.right) / 2;
  const cy = (target.top + target.bottom) / 2;
  if (panel && inside(x, cy, panel)) return null;
  const above = { x, y: target.top - 30 };
  const below = { x, y: target.bottom + 30 };
  const spots = [
    above.y < 76 ? below : above,
    above.y < 76 ? above : below,
    { x: target.left - 30, y: cy },
    { x: target.right + 30, y: cy },
  ];
  // 구슬(48px) 가운데가 화면 안 24px에 들어오고 챗봇 창에 덮이지 않는 첫 자리
  return (
    spots.find(
      (p) =>
        p.x >= 24 &&
        p.x <= view.width - 24 &&
        p.y >= 24 &&
        p.y <= view.height - 24 &&
        !(panel && inside(p.x, p.y, panel)),
    ) ?? null
  );
}
