// POST /api/records/{id}/recommendation — 기록 상세 'AI 추천' (F3 1순위, screens/07-record-detail.md '그룹과 AI 추천')
// 기존 그룹 중 하나를 골라 돌려준다. 그룹은 옮기지 않는다 (사용자가 목록에서 골라 옮김)
import {
  API_ERROR_STATUS,
  type ApiErrorBody,
  type ApiErrorCode,
  type RecommendGroupResponse,
} from '@space-log/shared';
import { getAuthedClient } from '@/shared/api/supabase/server';
import { recommendGroup } from '@/shared/api/worker';

/** 가공 서버가 글자를 다시 읽고 AI를 부르는 동안 기다린다 (잠든 Render 깨우기 포함) */
export const maxDuration = 90;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const errorResponse = (code: ApiErrorCode, message: string) =>
  Response.json({ error: { code, message } } satisfies ApiErrorBody, {
    status: API_ERROR_STATUS[code],
  });

interface Row {
  record_id: string;
  status: string;
  suggested_group_id: string | null;
  record_group: { is_default: boolean; ai_search_excluded: boolean } | null;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authed = await getAuthedClient(request);
  if (!authed) return errorResponse('UNAUTHORIZED', '로그인이 필요해요');
  const { id } = await params;
  const notFound = () =>
    errorResponse('RECORD_NOT_FOUND', '기록을 찾을 수 없어요');
  if (!UUID.test(id)) return notFound();

  // RLS로 본인 기록만. 소속 그룹은 외래 키 이름으로 고른다 (추천 그룹 연결과 겹침)
  const { data: r, error } = await authed.supabase
    .from('information_record')
    .select(
      'record_id, status, suggested_group_id, record_group!information_record_group_id_owner_id_fkey(is_default, ai_search_excluded)',
    )
    .eq('record_id', id)
    .neq('status', 'deleting')
    .maybeSingle<Row>();
  if (error) {
    console.error('[POST recommendation] 기록 조회 실패:', error);
    return errorResponse('INTERNAL_ERROR', '잠시 후 다시 시도해 주세요');
  }
  if (!r) return notFound();

  if (!r.record_group?.is_default)
    return errorResponse(
      'NOT_IN_DEFAULT_GROUP',
      "'분류 안 된 기록'에 있는 기록만 추천해요",
    );
  if (r.record_group.ai_search_excluded)
    return errorResponse(
      'AI_DISABLED_GROUP',
      'AI를 활용한 기록 수집이 꺼져 있는 그룹이에요. 챗봇 설정에서 켤 수 있어요.',
    );
  // 가공 전에는 추천하지 않는다: 가공 서버가 글자를 어차피 다시 뽑아야 해서 일을 두 번 하게 된다 (2026-11-30 결정)
  if (r.status !== 'done')
    return errorResponse('RECORD_NOT_READY', '정리가 끝나면 추천할 수 있어요');

  // 가공 뒤 남긴 추천이 있으면 AI를 다시 부르지 않는다 (2026-11-30 결정). 그룹을 지우면 외래 키가 null로 만든다
  if (r.suggested_group_id)
    return Response.json({
      group_id: r.suggested_group_id,
    } satisfies RecommendGroupResponse);

  const groupId = await recommendGroup(r.record_id);
  return Response.json({ group_id: groupId } satisfies RecommendGroupResponse);
}
