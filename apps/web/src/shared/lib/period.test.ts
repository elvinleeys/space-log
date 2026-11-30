import { describe, expect, it } from 'vitest';
import {
  inPeriod,
  addedDateLabel,
  addedMonthDay,
  daysAgo,
  agoLabel,
  addMonths,
  calendarDays,
  dateFieldLabel,
  parsePeriod,
  periodRange,
  shiftRange,
  toTimeRange,
  todayYmd,
} from './period';

// 한국 시간 2026-11-29 00:30 (UTC로는 전날 15:30)
const NOW = new Date('2026-11-28T15:30:00Z');

describe('기간 계산 (한국 시간)', () => {
  it('UTC로 전날이어도 한국 날짜로 오늘을 정한다', () => {
    expect(todayYmd(NOW)).toBe('2026-11-29');
  });

  it('오늘·이번 주(최근 7일)·이번 달(최근 30일)·전체', () => {
    expect(periodRange('today', null, NOW)).toEqual({
      from: '2026-11-29',
      to: '2026-11-29',
    });
    expect(periodRange('week', null, NOW)).toEqual({
      from: '2026-11-23',
      to: '2026-11-29',
    });
    expect(periodRange('month', null, NOW)).toEqual({
      from: '2026-10-31',
      to: '2026-11-29',
    });
    expect(periodRange('all', null, NOW)).toBeNull();
  });

  it('조회 범위는 한국 0시부터 다음 날 0시 전까지', () => {
    expect(toTimeRange({ from: '2026-11-29', to: '2026-11-29' })).toEqual({
      start: '2026-11-28T15:00:00.000Z',
      end: '2026-11-29T15:00:00.000Z',
    });
  });

  it('‹ ›는 같은 길이만큼 옮기고, 전체는 옮기지 않는다', () => {
    expect(shiftRange({ from: '2026-11-23', to: '2026-11-29' }, -1)).toEqual({
      from: '2026-11-16',
      to: '2026-11-22',
    });
    expect(shiftRange({ from: '2026-11-29', to: '2026-11-29' }, 1)).toEqual({
      from: '2026-11-30',
      to: '2026-11-30',
    });
    expect(shiftRange(null, 1)).toBeNull();
  });
});

describe('주소 검색값 검사', () => {
  it('정해진 값만 받는다', () => {
    expect(parsePeriod({ period: 'week' })).toEqual({
      period: 'week',
      custom: null,
    });
    expect(parsePeriod({ period: 'yesterday' })).toBeNull();
    expect(parsePeriod({})).toBeNull();
  });

  it('직접 지정은 날짜 형식을 검사하고, 거꾸로 고르면 바로잡는다. 날짜가 없거나 틀리면 전체로 보인다', () => {
    expect(
      parsePeriod({ period: 'custom', from: '2026-11-30', to: '2026-11-20' }),
    ).toEqual({
      period: 'custom',
      custom: { from: '2026-11-20', to: '2026-11-30' },
    });
    expect(
      parsePeriod({ period: 'custom', from: '2026-02-30', to: '2026-03-01' }),
    ).toEqual({ period: 'custom', custom: null });
    expect(
      parsePeriod({ period: 'custom', from: "1' or 1=1", to: '2026-03-01' }),
    ).toEqual({ period: 'custom', custom: null });
    expect(parsePeriod({ period: 'custom' })).toEqual({
      period: 'custom',
      custom: null,
    });
    expect(periodRange('custom', null, NOW)).toBeNull();
  });
});

describe('표기', () => {
  it('직접 지정 날짜 칸: YYYY. MM. DD', () => {
    expect(dateFieldLabel('2026-11-05')).toBe('2026. 11. 05');
  });

  it('달력: 2026년 11월은 일요일 11/1부터 6주, 앞뒤 달은 inMonth false', () => {
    const days = calendarDays('2026-11');
    expect(days).toHaveLength(42);
    expect(days[0]).toEqual({ ymd: '2026-11-01', day: 1, inMonth: true });
    expect(days[29]).toEqual({ ymd: '2026-11-30', day: 30, inMonth: true });
    expect(days[30]).toEqual({ ymd: '2026-12-01', day: 1, inMonth: false });
    expect(calendarDays('2026-12')[0]).toEqual({
      ymd: '2026-11-29',
      day: 29,
      inMonth: false,
    });
  });

  it('달 옮기기는 해를 넘긴다', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });

  it('넣은 날: 오늘·어제·n일 전·날짜', () => {
    expect(addedDateLabel('2026-11-28T15:10:00Z', NOW)).toBe('오늘'); // 한국 11/29 00:10
    expect(addedDateLabel('2026-11-28T14:50:00Z', NOW)).toBe('어제'); // 한국 11/28 23:50
    expect(addedDateLabel('2026-11-23T03:00:00Z', NOW)).toBe('6일 전');
    expect(addedDateLabel('2026-11-22T03:00:00Z', NOW)).toBe('11월 22일');
  });

  it('며칠 전(KST 날짜 기준)과 넣은 날 M월 D일', () => {
    expect(daysAgo('2026-11-28T15:10:00Z', NOW)).toBe(0); // 한국 11/29 00:10
    expect(daysAgo('2026-11-28T14:50:00Z', NOW)).toBe(1);
    expect(daysAgo('2026-11-17T03:00:00Z', NOW)).toBe(12);
    expect(addedMonthDay('2026-11-28T15:10:00Z')).toBe('11월 29일');
    expect(agoLabel('2026-11-28T14:50:00Z', NOW)).toBe('어제');
    expect(agoLabel('2026-11-17T03:00:00Z', NOW)).toBe('12일 전');
  });
});

describe('inPeriod', () => {
  const now = new Date('2026-11-30T03:00:00Z'); // KST 11-30 12:00
  it('오늘·이번 주(7일)·전체를 KST 날짜로 가른다', () => {
    expect(inPeriod('2026-11-29T15:30:00Z', 'today', now)).toBe(true); // KST 11-30 00:30
    expect(inPeriod('2026-11-29T14:30:00Z', 'today', now)).toBe(false); // KST 11-29 23:30
    expect(inPeriod('2026-11-24T00:00:00Z', 'week', now)).toBe(true);
    expect(inPeriod('2026-11-20T00:00:00Z', 'week', now)).toBe(false);
    expect(inPeriod('2020-01-01T00:00:00Z', 'all', now)).toBe(true);
  });
});
