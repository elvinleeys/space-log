import { describe, expect, it } from 'vitest';
import { trashedByLabel, trashLeft, trashLeftLabel } from './trash';

const DAY = 24 * 60 * 60 * 1000;
const now = Date.parse('2026-12-01T12:00:00Z');
const ago = (ms: number) => new Date(now - ms).toISOString();

describe('휴지통 남은 기간', () => {
  it('막 지운 기록은 29일 남음, 29일 넘게 지나면 오늘 지워져요', () => {
    expect(trashLeftLabel(ago(60_000), now)).toBe('29일 남음');
    expect(trashLeftLabel(ago(18 * DAY), now)).toBe('12일 남음');
    expect(trashLeft(ago(29.5 * DAY), now)).toEqual({ days: 0, today: true });
    expect(trashLeftLabel(ago(31 * DAY), now)).toBe('오늘 지워져요');
  });
});

describe('지운 곳', () => {
  it('직접 지움 · AI 앱 이름에 맞는 조사', () => {
    expect(trashedByLabel('user')).toBe('직접 지움');
    expect(trashedByLabel(null)).toBe('직접 지움');
    expect(trashedByLabel('Claude')).toBe('Claude가 지움');
    expect(trashedByLabel('클로드')).toBe('클로드가 지움');
    expect(trashedByLabel('제미넌')).toBe('제미넌이 지움');
  });
});
