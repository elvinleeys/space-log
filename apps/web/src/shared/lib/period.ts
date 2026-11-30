// 홈 기간 바 (screens/03-space.md). 기준은 기록을 넣은 시각(created_at)
// 시안(spacelog-data.js range)과 같은 규칙: 이번 주 = 오늘 포함 최근 7일, 이번 달 = 최근 30일,
// ‹ ›는 지금 기간을 같은 길이만큼 옮긴 '직접 지정'이 된다
// shortcut: 날짜 경계를 한국 시간(UTC+9)으로 고정했다. 서버(Vercel)는 UTC라 기준이 필요하다, 해외 사용자를 받으면 사용자 시간대를 쿠키로 받아 바꾼다

export const PERIODS = ['all', 'today', 'week', 'month', 'custom'] as const;
export type Period = (typeof PERIODS)[number];

/** 날짜 범위. 둘 다 포함하는 YYYY-MM-DD (한국 날짜) */
export interface DayRange {
  from: string;
  to: string;
}

const KST_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const YMD = /^\d{4}-\d{2}-\d{2}$/;

const ymdOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const msOf = (ymd: string) => Date.parse(`${ymd}T00:00:00Z`);

/** 한국 날짜 기준 오늘 */
export const todayYmd = (now = new Date()) => ymdOf(now.getTime() + KST_MS);

export const addDays = (ymd: string, n: number) =>
  ymdOf(msOf(ymd) + n * DAY_MS);

/** 올바른 YYYY-MM-DD인지 (없는 날짜 거름) */
export const isYmd = (v: unknown): v is string =>
  typeof v === 'string' && YMD.test(v) && ymdOf(msOf(v)) === v;

/** 기간의 날짜 범위. 전체는 null */
export function periodRange(
  period: Period,
  custom: DayRange | null,
  now = new Date(),
): DayRange | null {
  const today = todayYmd(now);
  if (period === 'today') return { from: today, to: today };
  if (period === 'week') return { from: addDays(today, -6), to: today };
  if (period === 'month') return { from: addDays(today, -29), to: today };
  if (period === 'custom' && custom) return custom;
  return null;
}

/** DB 조회용 시각 범위: from 0시(포함) ~ to 다음 날 0시(제외), 한국 시간 */
export function toTimeRange(range: DayRange): { start: string; end: string } {
  return {
    start: new Date(msOf(range.from) - KST_MS).toISOString(),
    end: new Date(msOf(range.to) + DAY_MS - KST_MS).toISOString(),
  };
}

/** ‹ ›: 같은 길이만큼 옮긴 범위. 전체는 null (옮길 수 없음) */
export function shiftRange(
  range: DayRange | null,
  dir: -1 | 1,
): DayRange | null {
  if (!range) return null;
  const span = (msOf(range.to) - msOf(range.from)) / DAY_MS + 1;
  return {
    from: addDays(range.from, dir * span),
    to: addDays(range.to, dir * span),
  };
}

/**
 * 주소 검색값 → 기간. 값이 틀리면 null(첫 진입 규칙을 따름).
 * 직접 지정은 시작·끝 날짜를 둘 다 고르기 전까지 전체 기간으로 보인다 (시안과 같음)
 */
export function parsePeriod(params: {
  period?: string | null;
  from?: string | null;
  to?: string | null;
}): { period: Period; custom: DayRange | null } | null {
  const p = params.period;
  if (p === 'custom') {
    const { from, to } = params;
    if (!isYmd(from) || !isYmd(to)) return { period: 'custom', custom: null };
    // 거꾸로 고르면 바로잡는다
    return {
      period: 'custom',
      custom: from <= to ? { from, to } : { from: to, to: from },
    };
  }
  return PERIODS.includes(p as Period) && p !== 'custom'
    ? { period: p as Period, custom: null }
    : null;
}

const md = (ymd: string) =>
  `${Number(ymd.slice(5, 7))}월 ${Number(ymd.slice(8, 10))}일`;

/** 직접 지정 날짜 칸 표기 (시안: '2026. 11. 01') */
export const dateFieldLabel = (ymd: string) => ymd.replaceAll('-', '. ');

/** 달력 한 달: 그달 1일이 든 주의 일요일부터 6주(42칸) */
export function calendarDays(
  ym: string,
): { ymd: string; day: number; inMonth: boolean }[] {
  const first = msOf(`${ym}-01`);
  const start = first - new Date(first).getUTCDay() * DAY_MS;
  return Array.from({ length: 42 }, (_, i) => {
    const ymd = ymdOf(start + i * DAY_MS);
    return { ymd, day: Number(ymd.slice(8, 10)), inMonth: ymd.startsWith(ym) };
  });
}

/** 'YYYY-MM'을 n달 옮긴다 */
export function addMonths(ym: string, n: number): string {
  const d = new Date(`${ym}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
}

/** 넣은 날이 오늘(KST)에서 며칠 전인지. 오늘이면 0 */
export function daysAgo(createdAt: string, now = new Date()): number {
  const day = ymdOf(Date.parse(createdAt) + KST_MS);
  return Math.max(0, Math.round((msOf(todayYmd(now)) - msOf(day)) / DAY_MS));
}

/** 그룹 창 기록 줄의 넣은 날: 오늘, 어제, n일 전 (시안 spacelog-data.js와 같이 날짜로 바꾸지 않는다) */
export function agoLabel(createdAt: string, now = new Date()): string {
  const days = daysAgo(createdAt, now);
  return days === 0 ? '오늘' : days === 1 ? '어제' : `${days}일 전`;
}

/** 넣은 날 'M월 D일' (KST) */
export const addedMonthDay = (createdAt: string) =>
  md(ymdOf(Date.parse(createdAt) + KST_MS));

/** 넣은 날 표기: 오늘, 어제, n일 전(2~6일), 11월 20일(7일 전부터) */
export function addedDateLabel(createdAt: string, now = new Date()): string {
  const days = daysAgo(createdAt, now);
  if (days <= 0) return '오늘';
  if (days === 1) return '어제';
  if (days <= 6) return `${days}일 전`;
  return addedMonthDay(createdAt);
}

/** 넣은 시각이 기간 안인지 (KST 날짜 기준, 전체는 늘 참). 그룹 창 기간 칩처럼 화면에서 바로 거를 때 쓴다 */
export function inPeriod(
  createdAt: string,
  period: Exclude<Period, 'custom'>,
  now = new Date(),
): boolean {
  if (period === 'all') return true;
  const range = periodRange(period, null, now);
  if (!range) return true;
  const { start, end } = toTimeRange(range);
  const t = new Date(createdAt).getTime();
  return t >= new Date(start).getTime() && t < new Date(end).getTime();
}
