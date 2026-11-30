import type { ChatReport } from '@space-log/shared';
import { NEXT_HEAD } from './report';

/** 답 재료로 쓰는 기록 한 개 (내 기록 안에서만 답한다, F9) */
export interface ChatMaterial {
  title: string;
  /** 종류 · 종류 정보 (예: '링크 · example.com') */
  kind: string;
  group: string;
  /** 넣은 날 'M월 D일' */
  added: string;
  /** AI 분석(핵심 1줄 + 요약 3개). 없으면 '' */
  summary: string;
  /** 메모·하이라이트 본문 */
  body: string;
  /** 메모 (original_context) */
  memo: string;
}

/** 재료 글 길이 상한 (한 기록에서 본문·메모가 너무 길면 자른다) */
const BODY_MAX = 1500;
const MEMO_MAX = 600;
/** 이전 대화를 몇 개까지 함께 보낼지 (이어 묻기) */
export const HISTORY_TURNS = 6;

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

export const SYSTEM_PROMPT = `너는 SPACELOG의 챗봇 '우주먼지'다. 사용자가 저장한 기록만 근거로 한국어로 답한다.
- 아래 '기록'과, 그 기록으로 나눈 '이전 대화'에 없는 내용은 지어내거나 외부 지식으로 보태지 않는다. 기록으로 답할 수 없으면 "내 기록에서 찾지 못했어요."라고만 답한다
- 질문이 '이것'·'그거'·'앞의 답'처럼 이전 대화를 가리키면 그 대화에서 다룬 기록과 내용을 이어서 다룬다
- URL·영상 링크의 원문은 저장하지 않으므로 제목·AI 분석·메모로만 판단한다
- 답 형식: 첫 줄에 핵심 한 문장, 그 아래 '· '로 시작하는 요약 3개. 근거 기록은 ‘제목’처럼 작은따옴표로 밝힌다
- 마크다운 제목·굵게·표 기호는 쓰지 않는다. 존댓말(해요체)로 짧게 쓴다`;

const materialText = (m: ChatMaterial, i: number) =>
  [
    `[${i + 1}] ‘${m.title}’ (${m.kind} · 그룹 ${m.group} · ${m.added} 넣음)`,
    m.summary && `AI 분석: ${m.summary}`,
    m.body && `본문: ${cut(m.body, BODY_MAX)}`,
    m.memo && `메모: ${cut(m.memo, MEMO_MAX)}`,
  ]
    .filter(Boolean)
    .join('\n');

/**
 * AI에 보낼 사용자 글: 이전 대화 몇 개 + 기록 재료 + 질문.
 * report가 있으면 묶음 분석: 서버가 센 숫자를 함께 주고, 요약과 '다음에 해 볼 것'을 쓰게 한다 (2026-11-30 결정)
 */
export function buildUserPrompt(opts: {
  question: string;
  materials: ChatMaterial[];
  history: { role: 'user' | 'assistant'; content: string }[];
  periodLabel?: string;
  report?: ChatReport;
}): string {
  const history = opts.history
    .slice(-HISTORY_TURNS)
    .map(
      (h) =>
        `${h.role === 'user' ? '사용자' : '우주먼지'}: ${cut(h.content, 500)}`,
    )
    .join('\n');
  const task = opts.report
    ? [
        `${opts.periodLabel}에 넣은 기록 ${opts.materials.length}개를 정리해 줘. 숫자는 아래 '센 결과'를 그대로 쓴다.`,
        `형식: 첫 줄 핵심 한 문장(가장 많이 넣은 그룹 중심으로 몇 개를 모았고 몇 개에 메모를 남겼는지, 예: 이번 주는 ‘제품 기획’ 중심으로 기록 35개를 모았고, 그중 10개에 생각을 남겼어요.)`,
        `그 아래 '· ' 요약 3개: 눈여겨볼 기록 3개를 골라 각각 '‘기록 제목’ — 그 기록의 핵심 한 줄'로 40자 안팎. 숫자는 되풀이하지 않는다`,
        `마지막에 '${NEXT_HEAD}:' 한 줄과 그 아래 '· '로 시작하는 제안 2~3개 (기록에 맞는 다음 행동: 메모 남기기, AI 분석, 그룹 정리 등, 한 줄씩)`,
        `센 결과:\n${[...opts.report.overview, ...opts.report.words.map((w) => `자주 나온 낱말 ${w.word} ${w.count}번`)].map((l) => `- ${l}`).join('\n')}`,
      ].join('\n')
    : opts.periodLabel
      ? `${opts.periodLabel}에 넣은 기록 ${opts.materials.length}개를 그룹별 흐름이 보이게 정리해 줘.`
      : history
        ? '아래 기록과 이전 대화만 근거로 질문에 답해 줘.'
        : '아래 기록만 근거로 질문에 답해 줘.';
  return [
    history && `이전 대화:\n${history}`,
    `기록:\n${opts.materials.map(materialText).join('\n\n')}`,
    `${task}\n질문: ${opts.question}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** AI 분석 칸(summary_detail)을 재료 한 줄로 */
export function summaryOf(detail: Record<string, unknown> | null): string {
  if (!detail) return '';
  const one = typeof detail.one_line === 'string' ? detail.one_line : '';
  const pts = Array.isArray(detail.key_points)
    ? detail.key_points.filter((x): x is string => typeof x === 'string')
    : [];
  return [one, ...pts].filter(Boolean).join(' / ');
}
