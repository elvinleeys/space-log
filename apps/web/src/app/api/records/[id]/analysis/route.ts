// POST /api/records/{id}/analysis — 'AI 분석하기'·다시 분석·다시 시도 (screens/07-record-detail.md)
// DELETE /api/records/{id}/analysis — AI 분석 지우기 (AI 정리글 + 요약본 벡터. 원문 조각 벡터는 남는다)
import {
  ANALYZABLE_RECORD_TYPES,
  API_ERROR_STATUS,
  canReanalyze,
  REANALYZE_MIN_CHARS,
  newMemoChars,
  type ApiErrorBody,
  type ApiErrorCode,
  type InformationRecord,
} from '@space-log/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { deleteSummaryVectors } from '@/shared/api/qdrant';
import { getAuthedClient } from '@/shared/api/supabase/server';
import { requestAnalysis } from '@/shared/api/worker';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const errorResponse = (code: ApiErrorCode, message: string) =>
  Response.json({ error: { code, message } } satisfies ApiErrorBody, {
    status: API_ERROR_STATUS[code],
  });

type Row = Pick<
  InformationRecord,
  | 'record_id'
  | 'record_type'
  | 'status'
  | 'original_context'
  | 'summary'
  | 'summary_detail'
  | 'analysis_status'
  | 'analyzed_context'
  | 'analysis_moved_at'
> & { record_group: { ai_search_excluded: boolean } | null };

/** 로그인·식별값 확인 후 기록과 그 그룹의 'AI 활용 꺼짐'을 읽는다. RLS로 남의 기록은 없음(404)과 같다 */
async function load(
  request: Request,
  params: Promise<{ id: string }>,
): Promise<
  | { ok: false; res: Response }
  | { ok: true; supabase: SupabaseClient; record: Row }
> {
  const authed = await getAuthedClient(request);
  if (!authed)
    return {
      ok: false,
      res: errorResponse('UNAUTHORIZED', '로그인이 필요해요'),
    };
  const { id } = await params;
  const notFound = {
    ok: false as const,
    res: errorResponse('RECORD_NOT_FOUND', '기록을 찾을 수 없어요'),
  };
  if (!UUID.test(id)) return notFound;
  const { data, error } = await authed.supabase
    .from('information_record')
    .select(
      'record_id, record_type, status, original_context, summary, summary_detail, analysis_status, analyzed_context, analysis_moved_at, record_group!information_record_group_id_owner_id_fkey(ai_search_excluded)',
    )
    .eq('record_id', id)
    .neq('status', 'deleting')
    .maybeSingle<Row>();
  if (error) return { ok: false, res: internal('기록 조회', error) };
  if (!data) return notFound;
  return { ok: true, supabase: authed.supabase, record: data };
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const loaded = await load(request, params);
  if (!loaded.ok) return loaded.res;
  const { supabase, record: r } = loaded;

  if (!ANALYZABLE_RECORD_TYPES.includes(r.record_type))
    return errorResponse(
      'ANALYSIS_NOT_SUPPORTED',
      '메모·하이라이트는 AI 분석을 하지 않아요',
    );
  if (r.record_group?.ai_search_excluded)
    return errorResponse(
      'AI_DISABLED_GROUP',
      'AI를 활용한 기록 수집이 꺼져 있는 그룹이에요. 챗봇 설정에서 켤 수 있어요.',
    );
  if (r.analysis_status === 'analyzing')
    return errorResponse('ANALYSIS_IN_PROGRESS', '지금 분석하고 있어요');
  // 분석이 있으면 다시 분석: 메모에 새로 쓴 글자가 10자 이상일 때만 (무한 호출 방지)
  if (r.analysis_status === 'done' && !canReanalyze(r)) {
    const n = newMemoChars(r);
    return errorResponse(
      'ANALYSIS_UNCHANGED',
      `메모에 ${REANALYZE_MIN_CHARS}자 이상 새로 쓰면 다시 분석할 수 있어요${n ? ` (지금 ${n}자)` : ''}`,
    );
  }

  // 분석 중이 아닐 때만 analyzing으로 바꾼다 (두 번 눌러도 요청은 한 번)
  const { data: started, error } = await supabase
    .from('information_record')
    .update({ analysis_status: 'analyzing' })
    .eq('record_id', r.record_id)
    .neq('analysis_status', 'analyzing')
    .neq('status', 'deleting')
    .select('record_id')
    .maybeSingle<{ record_id: string }>();
  if (error) return internal('분석 상태 저장', error);
  if (!started)
    return errorResponse('ANALYSIS_IN_PROGRESS', '지금 분석하고 있어요');

  // 응답 뒤에 가공 서버를 부른다. 끝나면 가공 서버가 done 또는 failed로 바꾼다
  requestAnalysis(r.record_id);
  return Response.json(
    { record: { record_id: r.record_id, analysis_status: 'analyzing' } },
    { status: 202 },
  );
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const loaded = await load(request, params);
  if (!loaded.ok) return loaded.res;
  const { supabase, record: r } = loaded;
  if (r.analysis_status === 'analyzing')
    return errorResponse('ANALYSIS_IN_PROGRESS', '지금 분석하고 있어요');

  // 기준 데이터(DB)를 먼저 비우고 요약본 벡터를 지운다
  const { error } = await supabase
    .from('information_record')
    .update({
      summary: null,
      summary_detail: null,
      analyzed_at: null,
      analyzed_context: null,
      analysis_moved_at: null,
      analysis_status: 'none',
    })
    .eq('record_id', r.record_id);
  if (error) return internal('분석 지우기', error);
  try {
    await deleteSummaryVectors(r.record_id);
  } catch (e) {
    // DB는 비웠다. 남은 요약본 벡터는 다음 분석 때 가공 서버가 바꿔 쓴다
    console.error('[DELETE analysis] 요약본 벡터 삭제 실패:', e);
  }
  return Response.json({
    record: { record_id: r.record_id, analysis_status: 'none' },
  });
}

function internal(step: string, error: unknown) {
  console.error(`[/api/records/{id}/analysis] ${step} 실패:`, error);
  return errorResponse('INTERNAL_ERROR', '잠시 후 다시 시도해 주세요');
}
