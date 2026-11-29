import { describe, expect, it } from 'vitest';
import {
  depthOrder,
  freeSpot,
  GAP,
  placeGroups,
  planetRadius,
  planetSize,
} from './layout';

describe('Space 행성 배치', () => {
  it('빈자리면 그 자리, 가까우면 GAP 밖으로 민다', () => {
    expect(freeSpot([], 10, 20)).toEqual({ x: 10, y: 20 });
    const p = freeSpot([{ id: 'a', x: 0, y: 0 }], 0, 0);
    expect(Math.hypot(p.x, p.y)).toBeGreaterThanOrEqual(GAP);
  });

  it('여러 그룹을 겹치지 않게 놓고, 같은 입력이면 같은 결과', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `g${i}`);
    const a = placeGroups(ids);
    const pts = [...a.values()];
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++)
        expect(
          Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y),
        ).toBeGreaterThanOrEqual(GAP);
    expect([...placeGroups(ids).entries()]).toEqual([...a.entries()]);
    expect(a.get('g0')).toEqual({ x: 0, y: 0 });
  });

  it('크기: 0개는 40, 많을수록 크고 반지름은 34 이상', () => {
    expect(planetSize(0, 5)).toBe(40);
    expect(planetSize(4, 5)).toBe(124);
    expect(planetSize(100, 100)).toBe(220);
    expect(planetRadius(0, 5)).toBe(34);
  });

  it('깊이: 최근 기록 순서, 기록 없는 그룹은 뒤', () => {
    const d = depthOrder(
      ['a', 'b', 'c'],
      new Map([
        ['a', '2026-11-01T00:00:00Z'],
        ['c', '2026-11-20T00:00:00Z'],
      ]),
    );
    expect([d.get('c'), d.get('a'), d.get('b')]).toEqual([0, 260, 520]);
  });
});
