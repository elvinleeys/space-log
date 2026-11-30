// GET /api/records/{id} — 기록 처리 상태 조회 (수집앱이 저장 뒤 상태와 추천 그룹을 확인)
// 필요한 값만 돌려준다. 더 필요해지면 select와 RecordStatusResponse를 함께 늘린다
import {
  API_ERROR_STATUS,
  type ApiErrorBody,
  type ApiErrorCode,
  type RecordStatusResponse,
  type UpdateRecordResponse,
  validateUpdateRecordRequest,
} from '@space-log/shared';
import { getAuthedClient } from '@/shared/api/supabase/server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const errorResponse = (code: ApiErrorCode, message: string) =>
  Response.json({ error: { code, message } } satisfies ApiErrorBody, {
    status: API_ERROR_STATUS[code],
  });

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authed = await getAuthedClient(request);
  if (!authed) return errorResponse('UNAUTHORIZED', '로그인이 필요해요');

  const { id: recordId } = await params;
  const notFound = () =>
    errorResponse('RECORD_NOT_FOUND', '기록을 찾을 수 없어요');
  if (!UUID.test(recordId)) return notFound();

  // RLS 때문에 남의 기록은 조회되지 않아 '없음'과 같게 404
  const { data: record, error } = await authed.supabase
    .from('information_record')
    .select('record_id, status, error_message, suggested_group_id')
    .eq('record_id', recordId)
    .maybeSingle<RecordStatusResponse['record']>();
  if (error) {
    console.error('[GET /api/records/{id}] 기록 조회 실패:', error);
    return errorResponse(
      'INTERNAL_ERROR',
      '기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요',
    );
  }
  if (!record) return notFound();

  return Response.json({ record } satisfies RecordStatusResponse);
}

// PATCH /api/records/{id} — 메모(original_context)·출처 링크(source_url) 고치기 (기록 상세 메모 자동 저장·링크 추가하기)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authed = await getAuthedClient(request);
  if (!authed) return errorResponse('UNAUTHORIZED', '로그인이 필요해요');

  const { id: recordId } = await params;
  const notFound = () =>
    errorResponse('RECORD_NOT_FOUND', '기록을 찾을 수 없어요');
  if (!UUID.test(recordId)) return notFound();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('INVALID_INPUT', '요청 본문이 JSON이 아니에요');
  }
  const checked = validateUpdateRecordRequest(body);
  if (!checked.ok) return errorResponse(checked.code, checked.message);

  // RLS로 본인 기록만 고쳐진다. 지우는 중(deleting)인 기록은 고치지 않는다
  const { data, error } = await authed.supabase
    .from('information_record')
    .update(checked.value)
    .eq('record_id', recordId)
    .neq('status', 'deleting')
    .select('record_id, original_context, source_url')
    .maybeSingle<UpdateRecordResponse['record']>();
  if (error) {
    console.error('[PATCH /api/records/{id}] 기록 저장 실패:', error);
    return errorResponse(
      'INTERNAL_ERROR',
      '저장하지 못했어요. 잠시 후 다시 시도해 주세요',
    );
  }
  if (!data) return notFound();
  return Response.json({ record: data } satisfies UpdateRecordResponse);
}
