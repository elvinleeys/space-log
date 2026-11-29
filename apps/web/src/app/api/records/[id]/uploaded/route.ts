// POST /api/records/{id}/uploaded — 업로드 완료 알림 (수집 흐름 3단계)
// 기록의 파일이 Storage에 모두 있으면 uploading → queued로 바꾸고 가공 서버에 요청한다.
// 이미 queued 이후 상태면 그대로 돌려준다 (응답을 못 받고 다시 보낸 경우)
import type {
  ApiErrorBody,
  ApiErrorCode,
  InformationRecord,
} from '@space-log/shared';
import { API_ERROR_STATUS } from '@space-log/shared';
import {
  RECORDS_BUCKET,
  createAdminClient,
  getAuthedClient,
} from '@/shared/api/supabase/server';
import { requestProcessing } from '@/shared/api/worker';

// 응답 뒤 가공 서버 요청(after)을 기다리는 시간(최대 60초, Render가 깨는 시간)까지 함수를 살려 둔다
export const maxDuration = 90;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const errorResponse = (code: ApiErrorCode, message: string) =>
  Response.json({ error: { code, message } } satisfies ApiErrorBody, {
    status: API_ERROR_STATUS[code],
  });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authed = await getAuthedClient(request);
  if (!authed) return errorResponse('UNAUTHORIZED', '로그인이 필요해요');
  const { supabase, user } = authed;

  const { id: recordId } = await params;
  const notFound = () =>
    errorResponse('RECORD_NOT_FOUND', '기록을 찾을 수 없어요');
  if (!UUID.test(recordId)) return notFound();

  // RLS 때문에 남의 기록은 조회되지 않아 '없음'과 같게 404
  const { data: record, error: recordError } = await supabase
    .from('information_record')
    .select()
    .eq('record_id', recordId)
    .maybeSingle<InformationRecord>();
  if (recordError) return internalError('기록 조회', recordError);
  if (!record) return notFound();
  if (record.status !== 'uploading') return Response.json({ record });

  const { data: files, error: filesError } = await supabase
    .from('record_file')
    .select('file_path')
    .eq('record_id', recordId)
    .returns<{ file_path: string }[]>();
  if (filesError || !files) return internalError('파일 목록 조회', filesError);

  // 파일은 {owner}/{record}/{file}.{형식}에 올라간다 (POST /api/records)
  const { data: stored, error: listError } = await createAdminClient()
    .storage.from(RECORDS_BUCKET)
    .list(`${user.id}/${recordId}`, { limit: 100 });
  if (listError || !stored) return internalError('업로드 확인', listError);
  const storedNames = new Set(stored.map((o) => o.name));
  const missing = files.filter(
    (f) => !storedNames.has(f.file_path.split('/').pop()!),
  );
  if (files.length === 0 || missing.length > 0)
    return errorResponse(
      'UPLOAD_INCOMPLETE',
      '아직 올라가지 않은 파일이 있어요',
    );

  // 동시에 두 번 와도 가공 요청은 한 번만 가게 uploading일 때만 바꾼다
  const { data: queued, error: updateError } = await supabase
    .from('information_record')
    .update({ status: 'queued' })
    .eq('record_id', recordId)
    .eq('status', 'uploading')
    .select()
    .maybeSingle<InformationRecord>();
  if (updateError) return internalError('상태 변경', updateError);
  if (!queued)
    return Response.json({ record: { ...record, status: 'queued' } });

  requestProcessing(recordId);
  return Response.json({ record: queued });
}

function internalError(step: string, error: unknown) {
  console.error(`[POST /api/records/{id}/uploaded] ${step} 실패:`, error);
  return errorResponse(
    'INTERNAL_ERROR',
    '저장하지 못했어요. 잠시 후 다시 시도해 주세요',
  );
}
