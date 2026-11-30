import type {
  ApiErrorBody,
  UpdateRecordRequest,
  UpdateRecordResponse,
} from '@space-log/shared';

/**
 * 기록 메모·출처 링크 저장 (PATCH /api/records/{id}, 쿠키 세션).
 * keepalive: 상세를 닫거나 다른 기록으로 넘어가며 화면이 사라져도 요청을 끝까지 보낸다
 */
export async function updateRecord(
  recordId: string,
  patch: UpdateRecordRequest,
  opts: { keepalive?: boolean } = {},
): Promise<
  { ok: true; record: UpdateRecordResponse['record'] } | { ok: false; message: string }
> {
  try {
    const res = await fetch(`/api/records/${encodeURIComponent(recordId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
      keepalive: opts.keepalive,
    });
    const body: unknown = await res.json().catch(() => null);
    if (res.ok) return { ok: true, record: (body as UpdateRecordResponse).record };
    return {
      ok: false,
      message:
        (body as ApiErrorBody | null)?.error?.message ??
        '저장하지 못했어요. 잠시 후 다시 시도해 주세요',
    };
  } catch {
    return { ok: false, message: '서버에 연결하지 못했어요' };
  }
}
