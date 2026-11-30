import type { ApiErrorBody, RecommendGroupResponse } from '@space-log/shared';

/**
 * 기록 상세 'AI 추천' (POST /api/records/{id}/recommendation, 쿠키 세션).
 * groupId가 null이면 알맞은 그룹을 찾지 못함. 그룹은 옮기지 않는다
 */
export async function requestRecommendation(
  recordId: string,
): Promise<
  { ok: true; groupId: string | null } | { ok: false; message: string }
> {
  try {
    const res = await fetch(
      `/api/records/${encodeURIComponent(recordId)}/recommendation`,
      { method: 'POST' },
    );
    const body: unknown = await res.json().catch(() => null);
    if (res.ok)
      return { ok: true, groupId: (body as RecommendGroupResponse).group_id };
    return {
      ok: false,
      message:
        (body as ApiErrorBody | null)?.error?.message ??
        '잠시 후 다시 시도해 주세요',
    };
  } catch {
    return { ok: false, message: '서버에 연결하지 못했어요' };
  }
}
