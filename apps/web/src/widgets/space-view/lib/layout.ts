// Space 행성 배치 계산 (시안 spacelog-data.js freeSpot, W01_Home 크기·깊이 규칙). 위치는 저장하지 않고 그릴 때마다 같은 값을 계산한다

/** 행성 사이 최소 거리 */
export const GAP = 320;
/** 최근에 기록을 넣은 그룹일수록 앞(가까이)에 둔다. 한 칸 깊이 */
export const DEPTH_STEP = 260;

type Spot = { id: string; x: number; y: number };

/** (x, y)에서 다른 행성과 GAP 이상 떨어진 가장 가까운 자리. 고리 모양으로 40씩 넓혀 24방향을 본다 */
export function freeSpot(
  list: Spot[],
  x: number,
  y: number,
): { x: number; y: number } {
  const ok = (px: number, py: number) =>
    list.every((p) => Math.hypot(p.x - px, p.y - py) >= GAP);
  if (ok(x, y)) return { x, y };
  for (let r = 40; r < 4000; r += 40)
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const px = Math.round(x + Math.cos(a) * r);
      const py = Math.round(y + Math.sin(a) * r);
      if (ok(px, py)) return { x: px, y: py };
    }
  return { x, y };
}

/** 그룹을 주어진 순서(만든 순서)대로 지금까지 놓인 행성들의 가운데 근처 빈자리에 놓는다 */
export function placeGroups(
  ids: string[],
): Map<string, { x: number; y: number }> {
  const placed: Spot[] = [];
  for (const id of ids) {
    const n = placed.length || 1;
    const cx = Math.round(placed.reduce((s, p) => s + p.x, 0) / n);
    const cy = Math.round(placed.reduce((s, p) => s + p.y, 0) / n);
    placed.push({ id, ...freeSpot(placed, cx, cy) });
  }
  return new Map(placed.map((p) => [p.id, { x: p.x, y: p.y }]));
}

/** 행성 지름(화면 기준 값): 기록이 없으면 40, 많을수록 크게 (최대 220) */
export function planetSize(count: number, maxCount: number) {
  if (!count) return 40;
  return maxCount > 27
    ? 64 + 156 * Math.sqrt(count / maxCount)
    : 64 + Math.sqrt(count) * 30;
}

/** 행성 반지름 (3D 단위) */
export const planetRadius = (count: number, maxCount: number) =>
  Math.max(34, planetSize(count, maxCount) / 2);

/** 깊이: 마지막 기록이 최근인 그룹부터 0, 260, 520… (기록이 없으면 뒤로) */
export function depthOrder(
  ids: string[],
  lastAt: Map<string, string>,
): Map<string, number> {
  const order = [...ids].sort((a, b) =>
    (lastAt.get(b) ?? '').localeCompare(lastAt.get(a) ?? ''),
  );
  return new Map(order.map((id, i) => [id, i * DEPTH_STEP]));
}
