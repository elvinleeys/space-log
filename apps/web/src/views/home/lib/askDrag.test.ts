import { describe, expect, it } from 'vitest';
import { clampOffset, isDrag, restoreOffset } from './askDrag';

// 1440×900 화면, 제자리 물어보기 버튼 (가운데 아래)
const view = { width: 1440, height: 900 };
const home = { left: 782, top: 832, right: 896, bottom: 876 };

describe('물어보기 버튼 끌기', () => {
  it('5px 미만은 누른 것', () => {
    expect(isDrag(3, 3)).toBe(false);
    expect(isDrag(3, 4)).toBe(true);
  });

  it('화면 가장자리 8px 안쪽으로 줄인다', () => {
    expect(clampOffset({ x: 9999, y: 9999 }, home, view)).toEqual({
      x: 1440 - 8 - 896,
      y: 900 - 8 - 876,
    });
    expect(clampOffset({ x: -9999, y: -9999 }, home, view)).toEqual({
      x: 8 - 782,
      y: 8 - 832,
    });
    expect(clampOffset({ x: -100.4, y: -50.6 }, home, view)).toEqual({
      x: -100,
      y: -51,
    });
  });

  it('기억한 자리: 화면 안이면 그대로, 밖이거나 깨졌으면 제자리', () => {
    expect(restoreOffset('{"x":-300,"y":-200}', home, view)).toEqual({
      x: -300,
      y: -200,
    });
    expect(restoreOffset('{"x":900,"y":0}', home, view)).toBeNull();
    expect(restoreOffset('nope', home, view)).toBeNull();
    expect(restoreOffset('{"x":"a"}', home, view)).toBeNull();
    expect(restoreOffset(null, home, view)).toBeNull();
  });
});
