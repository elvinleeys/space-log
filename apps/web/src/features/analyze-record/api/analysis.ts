import type { ApiErrorBody } from '@space-log/shared';

type Result = { ok: true } | { ok: false; message: string };

async function call(
  recordId: string,
  method: 'POST' | 'DELETE',
): Promise<Result> {
  try {
    const res = await fetch(
      `/api/records/${encodeURIComponent(recordId)}/analysis`,
      { method },
    );
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    return {
      ok: false,
      message: body?.error?.message ?? '잠시 후 다시 시도해 주세요',
    };
  } catch {
    return { ok: false, message: '서버에 연결하지 못했어요' };
  }
}

/** 'AI 분석하기'·다시 분석·다시 시도 (POST /api/records/{id}/analysis, 쿠키 세션) */
export const startAnalysis = (recordId: string) => call(recordId, 'POST');

/** AI 분석 지우기 (DELETE /api/records/{id}/analysis) */
export const clearAnalysis = (recordId: string) => call(recordId, 'DELETE');
