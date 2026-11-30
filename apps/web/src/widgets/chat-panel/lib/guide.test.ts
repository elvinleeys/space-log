import { describe, expect, it } from 'vitest';
import { guideSpot } from './guide';

const box = (left: number, top: number, w: number, h: number) => ({
  left,
  top,
  right: left + w,
  bottom: top + h,
});

const view = { width: 1440, height: 900 };

describe('guideSpot (우주먼지 길잡이 자리)', () => {
  it('위 자리가 챗봇 창에 덮이면(기록 넣기 버튼) 아래 → 왼쪽', () => {
    // 1440×900: 챗봇 창 500~940 × 256~816, 기록 넣기 544~769 × 832~876
    const panel = box(500, 256, 440, 560);
    expect(guideSpot(box(544, 832, 225, 44), panel, view)).toEqual({
      x: 514,
      y: 854,
    });
  });

  it('버튼 가운데 위 30px', () => {
    expect(guideSpot(box(100, 800, 200, 44), null, view)).toEqual({
      x: 200,
      y: 770,
    });
  });
  it('위쪽이 화면 76px 안이면 버튼 아래 30px', () => {
    expect(guideSpot(box(1000, 24, 400, 56), null, view)).toEqual({
      x: 1200,
      y: 110,
    });
  });
  it('챗봇 창에 가려진 버튼·크기 없는 버튼은 날지 않는다', () => {
    const panel = box(500, 256, 440, 560);
    expect(guideSpot(box(600, 400, 100, 40), panel, view)).toBeNull();
    expect(guideSpot(box(0, 0, 0, 0), null, view)).toBeNull();
    expect(guideSpot(box(100, 400, 100, 40), panel, view)).not.toBeNull();
  });
});
