import type { ChatReport } from '@space-log/shared';

/** 보고서 재료로 쓰는 기록 한 개 */
export interface ReportRecord {
  title: string;
  group: string;
  /** 메모 (original_context) */
  memo: string;
  /** 메모·하이라이트 본문 */
  body: string;
}

/** 그룹별 목록에 그룹마다 보여 줄 기록 수 (시안 4개) */
const ITEMS_PER_GROUP = 4;
/** 제목 옆 메모 앞부분 길이 (시안 48자) */
const MEMO_LEAD = 48;
const WORDS_MAX = 5;

// 낱말 끝에서 떼는 흔한 조사·어미 (긴 것부터). 형태소 분석기 없이 어림한다 (2026-11-30 결정)
const ENDINGS = [
  '에서는',
  '으로는',
  '이라고',
  '에서',
  '에게',
  '한테',
  '까지',
  '부터',
  '처럼',
  '보다',
  '으로',
  '이랑',
  '하고',
  '에는',
  '이나',
  '이다',
  '이에요',
  '예요',
  '입니다',
  '했다',
  '한다',
  '해요',
  '하기',
  '하는',
  '은',
  '는',
  '이',
  '가',
  '을',
  '를',
  '에',
  '의',
  '와',
  '과',
  '도',
  '로',
  '만',
  '나',
  '랑',
];
const STOP = new Set([
  '기록',
  '메모',
  '그리고',
  '그런데',
  '하지만',
  '그래서',
  '있다',
  '없다',
  '있어요',
  '없어요',
  '이번',
  '오늘',
  '우주먼지',
  '답변',
  '정말',
  '너무',
  '같은',
  '위해',
  '대한',
  '때문',
  '보여',
  '주자',
  '하자',
  '있는',
  '없는',
  '많다',
  '낫다',
]);

const stem = (w: string) => {
  for (const e of ENDINGS)
    if (w.length - e.length >= 2 && w.endsWith(e)) return w.slice(0, -e.length);
  return w;
};

/**
 * 자주 나온 낱말: 띄어쓰기로 나누고 흔한 조사를 떼어 2자 이상만 센다. 2번 이상 나온 것 상위 5개 (같으면 먼저 나온 것)
 */
export function frequentWords(texts: string[]): {
  word: string;
  count: number;
}[] {
  const counts = new Map<string, number>();
  for (const t of texts)
    for (const raw of t
      .toLowerCase()
      .split(/[\s.,!?·…'"“”‘’()[\]{}:;/\\\-—~]+/)) {
      const w = stem(raw);
      if (w.length < 2 || /^\d+$/.test(w) || STOP.has(w)) continue;
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  return [...counts]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, WORDS_MAX)
    .map(([word, count]) => ({ word, count }));
}

const lead = (s: string) => {
  const t = s.trim().replace(/\s+/g, ' ');
  return t.length > MEMO_LEAD ? `${t.slice(0, MEMO_LEAD)}…` : t;
};

/**
 * 묶음 분석 보고서에서 서버가 계산하는 부분 (시안 '이번 주 기록 정리' 문구 그대로).
 * scope: '이번 주'·'‘제품 기획’ 그룹' 처럼 보고서 범위를 가리키는 말. key·points·next는 AI가 채운다
 */
export function buildReport(
  records: ReportRecord[],
  scope: { title: string; label: string },
): ChatReport {
  const by = new Map<string, ReportRecord[]>();
  for (const r of records) by.set(r.group, [...(by.get(r.group) ?? []), r]);
  const groups = [...by].sort((a, b) => b[1].length - a[1].length);
  const memoN = records.filter((r) => r.memo.trim()).length;
  const top = groups[0];
  return {
    title: scope.title,
    intro: `${scope.label}에 넣은 기록을 그룹별로 정리했어요. 기록 제목 옆은 남겨 둔 메모의 앞부분이에요.`,
    overview: [
      `${scope.label}에 넣은 기록 ${records.length}개, 그룹 ${groups.length}곳`,
      top
        ? `가장 많이 넣은 그룹은 ‘${top[0]}’(${top[1].length}개)이에요`
        : '아직 넣은 기록이 없어요',
      `메모를 남긴 기록 ${memoN}개, 메모가 없는 기록 ${records.length - memoN}개`,
    ],
    groups: groups.map(([name, rs]) => ({
      name,
      count: rs.length,
      items: rs
        .slice(0, ITEMS_PER_GROUP)
        .map((r) => (r.memo.trim() ? `${r.title} — ${lead(r.memo)}` : r.title)),
    })),
    words: frequentWords(records.flatMap((r) => [r.title, r.memo, r.body])),
    key: '',
    points: [],
    next: [],
  };
}

/** AI 답의 '다음에 해 볼 것' 머리 */
export const NEXT_HEAD = '다음에 해 볼 것';

/**
 * 보고서 AI 답 나누기: 첫 줄들 = 핵심 1줄, '·' 줄 = 요약(3개까지), '다음에 해 볼 것' 아래 '·' 줄 = 다음에 해 볼 것
 */
export function splitReportAnswer(text: string): {
  key: string;
  points: string[];
  next: string[];
} {
  const POINT = /^[·•-]\s*/;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const at = lines.findIndex((l) => l.replace(/[:：]$/, '') === NEXT_HEAD);
  const head = at >= 0 ? lines.slice(0, at) : lines;
  const tail = at >= 0 ? lines.slice(at + 1) : [];
  return {
    key: head.filter((l) => !POINT.test(l)).join(' '),
    points: head
      .filter((l) => POINT.test(l))
      .map((l) => l.replace(POINT, ''))
      .slice(0, 3),
    next: tail
      .map((l) => l.replace(POINT, ''))
      .filter(Boolean)
      .slice(0, 3),
  };
}

/** 복사용 전체 보고서 글 (새 창 '복사') */
export function reportText(r: ChatReport): string {
  const sec = (h: string, items: string[]) =>
    items.length ? `${h}\n${items.map((t) => `· ${t}`).join('\n')}` : '';
  return [
    r.title,
    r.intro,
    sec('한눈에 보기', r.overview),
    ...r.groups.map((g) => sec(`${g.name} · ${g.count}개`, g.items)),
    sec(
      '자주 나온 낱말',
      r.words.map((w) => `${w.word} · ${w.count}번`),
    ),
    sec(NEXT_HEAD, r.next),
  ]
    .filter(Boolean)
    .join('\n\n');
}
