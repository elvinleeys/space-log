import type { ChatAction } from '@space-log/shared';
import { FAQ_ANSWERS, FAQ_QUESTIONS } from '../model/faq';

/** 기간 정리에서 다루는 기간 (shared/lib/period의 Period와 같은 이름) */
export type ChatPeriod = 'today' | 'week' | 'month';

export type ChatIntent =
  | { kind: 'faq'; answer: string; act: ChatAction | null }
  /** 묶음 분석 보고서: 기간·그룹 (둘 중 하나 이상) */
  | { kind: 'report'; period: ChatPeriod | null; group: string | null }
  /** 기록 하나 분석: 따옴표 안 제목, '이 기록'처럼 앞 답을 가리킴 */
  | { kind: 'analyze'; title: string | null; refers: boolean }
  /** '분류 안 된 기록 정리해줘' (AI 그룹 추천) */
  | { kind: 'recommend' }
  | { kind: 'search'; wantFind: boolean };

const PERIOD_WORDS: [RegExp, ChatPeriod][] = [
  [/오늘/, 'today'],
  [/이번 ?주|일주일/, 'week'],
  [/이번 ?달|한 ?달/, 'month'],
];

const QUOTED = /[‘'"“]([^’'"”]{2,})[’'"”]/;

/**
 * 질문 의도 (시안 send()의 판단을 바탕으로).
 * 1) '분류 안 된 기록 정리해줘' → AI 그룹 추천 (F3)
 * 2) 기간·그룹 이름이 들어간 정리·요약·분석 요청 → 묶음 분석 보고서 (계산 + AI, 2026-11-30 결정)
 * 3) 사용법 질문(뭐·어떻게·방법…)이 FAQ와 맞으면 → FAQ 답 (AI 부르지 않음)
 * 4) 기록 제목(따옴표)이나 '이 기록'을 분석해 달라는 요청 → 기록 하나 분석. 따옴표가 없으면 서버가 제목을 찾아본다
 * 5) 나머지 → 내 기록 검색. 찾는 질문(찾아·어디·있었…)이면 못 찾았을 때 꺼진 그룹 안내를 붙인다
 * groupNames: 이 사용자의 그룹 이름 (그룹 단위 보고서)
 */
export function detectIntent(
  question: string,
  groupNames: string[] = [],
): ChatIntent {
  const q = question.trim();
  const UNSORTED = /분류\s*안\s*된/;
  if (
    UNSORTED.test(q) &&
    /정리|추천|어디|옮기|나눠|분류해/.test(q.replace(UNSORTED, ''))
  )
    return { kind: 'recommend' };

  const period = PERIOD_WORDS.find(([re]) => re.test(q))?.[1] ?? null;
  const group =
    [...groupNames]
      .sort((a, b) => b.length - a.length)
      .find((g) => g.length >= 2 && q.includes(g)) ?? null;
  const summarize =
    (/정리|요약|해석|분석/.test(q) && !/뭐|무엇|어떻게|란\b/.test(q)) ||
    (/이번 ?주/.test(q) && /기록/.test(q) && /알려|보여|뭐 ?있/.test(q));
  if (summarize && (period || group)) return { kind: 'report', period, group };

  const wantFind = /찾아|찾기|찾고|찾을|어디|있었|있어\?/.test(q);
  // FAQ 질문을 그대로 물으면(추천 칩 '기록이 안 보여요' 등) 사용법 질문으로 본다
  const howTo =
    (/뭐|무엇|어떻게|방법|할 수|나요|려면/.test(q) && !wantFind) ||
    FAQ_QUESTIONS.some((f) => !f.soon && f.q === q);
  const faq = howTo && FAQ_ANSWERS.find((f) => f.match.test(q));
  if (faq) return { kind: 'faq', answer: faq.answer, act: faq.act ?? null };

  if (/분석/.test(q) && summarize) {
    const title = q.match(QUOTED)?.[1]?.trim() ?? null;
    const refers = /(이|그|저|방금|위|앞의?)\s*기록/.test(q);
    return { kind: 'analyze', title, refers };
  }

  return {
    kind: 'search',
    wantFind: wantFind && !/어떻게|방법|검색/.test(q),
  };
}

/** 첫 질문으로 대화 제목 (목록 한 줄) */
export const conversationTitle = (question: string) => {
  const t = question.trim().replace(/\s+/g, ' ');
  return t.length > 40 ? `${t.slice(0, 40)}…` : t;
};
