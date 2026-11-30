import type { ChatAction } from '@space-log/shared';
import { FAQ_ANSWERS, FAQ_QUESTIONS } from '../model/faq';

/** 기간 정리에서 다루는 기간 (shared/lib/period의 Period와 같은 이름) */
export type ChatPeriod = 'today' | 'week' | 'month';

export type ChatIntent =
  | { kind: 'faq'; answer: string; act: ChatAction | null }
  | { kind: 'period'; period: ChatPeriod }
  | { kind: 'search'; wantFind: boolean };

const PERIOD_WORDS: [RegExp, ChatPeriod][] = [
  [/오늘/, 'today'],
  [/이번 ?주|일주일/, 'week'],
  [/이번 ?달|한 ?달/, 'month'],
];

/**
 * 질문 의도 (시안 send()의 판단을 그대로 옮김).
 * 1) 기간이 들어간 정리·요약·분석 요청 → 그 기간 기록으로 AI가 정리 (묶음 분석 보고서는 3단계, 2026-11-30 결정)
 * 2) 사용법 질문(뭐·어떻게·방법…)이 FAQ와 맞으면 → FAQ 답 (AI 부르지 않음)
 * 3) 나머지 → 내 기록 검색. 찾는 질문(찾아·어디·있었…)이면 못 찾았을 때 꺼진 그룹 안내를 붙인다
 */
export function detectIntent(question: string): ChatIntent {
  const q = question.trim();
  const period = PERIOD_WORDS.find(([re]) => re.test(q))?.[1];
  const summarize =
    (/정리|요약|해석|분석/.test(q) && !/뭐|무엇|어떻게|란\b/.test(q)) ||
    (/이번 ?주/.test(q) && /기록/.test(q) && /알려|보여|뭐 ?있/.test(q));
  if (summarize && period) return { kind: 'period', period };

  const wantFind = /찾아|찾기|찾고|찾을|어디|있었|있어\?/.test(q);
  // FAQ 질문을 그대로 물으면(추천 칩 '기록이 안 보여요' 등) 사용법 질문으로 본다
  const howTo =
    (/뭐|무엇|어떻게|방법|할 수|나요|려면/.test(q) && !wantFind) ||
    FAQ_QUESTIONS.some((f) => !f.soon && f.q === q);
  const faq = howTo && FAQ_ANSWERS.find((f) => f.match.test(q));
  if (faq) return { kind: 'faq', answer: faq.answer, act: faq.act ?? null };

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
