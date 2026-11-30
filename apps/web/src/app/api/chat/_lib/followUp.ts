// 같은 대화 안에서 이어 묻기 (2026-11-30 결정: 앞 답의 출처를 이어 쓰고 직전 질문을 검색 글에 붙인다)

export type HistoryRow = {
  role: 'user' | 'assistant';
  content: string;
  sources: string[] | null;
};

/**
 * 이어 묻기 재료: 직전 질문(검색 글에 붙인다)과 앞 답들의 출처 기록 id (최근 답부터, 겹치지 않게).
 * '이전 대화 중 이것을 분석해줘'처럼 앞 대화를 가리키는 질문도 같은 기록으로 이어 답하게 한다
 */
export function followUpOf(history: HistoryRow[]): {
  lastQuestion: string | null;
  sourceIds: string[];
} {
  const recent = [...history].reverse();
  return {
    lastQuestion: recent.find((h) => h.role === 'user')?.content ?? null,
    sourceIds: [
      ...new Set(
        recent
          .filter((h) => h.role === 'assistant')
          .flatMap((h) => h.sources ?? []),
      ),
    ],
  };
}
