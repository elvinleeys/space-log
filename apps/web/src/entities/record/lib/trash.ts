/** 휴지통 보관 기간 (가공 서버 purge_trashed와 같은 30일) */
export const TRASH_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

/** 완전히 지워지기까지 남은 날. 하루가 안 남았으면 today (화면 '오늘 지워져요', 붉은 글자) */
export function trashLeft(
  trashedAt: string,
  now = Date.now(),
): { days: number; today: boolean } {
  const days = Math.floor(
    (Date.parse(trashedAt) + TRASH_DAYS * DAY - now) / DAY,
  );
  return { days: Math.max(days, 0), today: days < 1 };
}

export const trashLeftLabel = (trashedAt: string, now = Date.now()) => {
  const { days, today } = trashLeft(trashedAt, now);
  return today ? '오늘 지워져요' : `${days}일 남음`;
};

/** 받침이 있으면 '이', 없거나 한글이 아니면 '가' */
const subject = (name: string) => {
  const c = name.charCodeAt(name.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 !== 0 ? '이' : '가';
};

/** 지운 곳: 'user' → '직접 지움', AI 앱 이름 → 'Claude가 지움' */
export function trashedByLabel(by: string | null): string {
  if (!by || by === 'user') return '직접 지움';
  return `${by}${subject(by)} 지움`;
}
