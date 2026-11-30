// GET /api/chat/conversations — 챗봇 대화 목록 (최근 대화부터, 화면 '대화' 탭)
import {
  API_ERROR_STATUS,
  type ApiErrorBody,
  type ConversationListResponse,
} from '@space-log/shared';
import { getAuthedClient } from '@/shared/api/supabase/server';

/** 목록에 보여 줄 대화 수 */
const LIST_LIMIT = 50;

export async function GET(request: Request) {
  const authed = await getAuthedClient(request);
  if (!authed)
    return Response.json(
      {
        error: { code: 'UNAUTHORIZED', message: '로그인이 필요해요' },
      } satisfies ApiErrorBody,
      { status: API_ERROR_STATUS.UNAUTHORIZED },
    );
  // RLS로 본인 대화만
  const { data, error } = await authed.supabase
    .from('chat_conversation')
    .select('conversation_id, title, updated_at')
    .order('updated_at', { ascending: false })
    .limit(LIST_LIMIT)
    .returns<ConversationListResponse['conversations']>();
  if (error) {
    console.error('[GET /api/chat/conversations] 조회 실패:', error);
    return Response.json(
      {
        error: { code: 'INTERNAL_ERROR', message: '대화를 불러오지 못했어요' },
      } satisfies ApiErrorBody,
      { status: API_ERROR_STATUS.INTERNAL_ERROR },
    );
  }
  return Response.json({
    conversations: data ?? [],
  } satisfies ConversationListResponse);
}
