// GET /api/chat/conversations/{id} — 대화 하나의 질문·답(출처 카드 포함), DELETE — 대화 지우기
import {
  API_ERROR_STATUS,
  type ApiErrorBody,
  type ConversationResponse,
  type ApiErrorCode,
  type ChatReport,
  type ChatRole,
} from '@space-log/shared';
import { getAuthedClient } from '@/shared/api/supabase/server';
import { loadRecords, toSource } from '../../_lib/records';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const errorResponse = (code: ApiErrorCode, message: string) =>
  Response.json({ error: { code, message } } satisfies ApiErrorBody, {
    status: API_ERROR_STATUS[code],
  });

async function auth(request: Request, params: Promise<{ id: string }>) {
  const authed = await getAuthedClient(request);
  if (!authed)
    return { res: errorResponse('UNAUTHORIZED', '로그인이 필요해요') };
  const { id } = await params;
  if (!UUID.test(id))
    return { res: errorResponse('RECORD_NOT_FOUND', '대화를 찾을 수 없어요') };
  return { supabase: authed.supabase, id };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const a = await auth(request, params);
  if (!a.supabase) return a.res;
  const { supabase, id } = a;
  const [conv, msgs] = await Promise.all([
    supabase
      .from('chat_conversation')
      .select('conversation_id, title')
      .eq('conversation_id', id)
      .maybeSingle<{ conversation_id: string; title: string }>(),
    supabase
      .from('chat_message')
      .select('message_id, role, content, sources, saved_record_id, report')
      .eq('conversation_id', id)
      .order('created_at')
      .returns<
        {
          message_id: string;
          role: ChatRole;
          content: string;
          sources: string[];
          saved_record_id: string | null;
          report: ChatReport | null;
        }[]
      >(),
  ]);
  if (conv.error || msgs.error) {
    console.error(
      '[GET /api/chat/conversations/{id}] 조회 실패:',
      conv.error ?? msgs.error,
    );
    return errorResponse('INTERNAL_ERROR', '대화를 불러오지 못했어요');
  }
  if (!conv.data)
    return errorResponse('RECORD_NOT_FOUND', '대화를 찾을 수 없어요');
  // 출처 카드: 지금도 있는 기록만 (지웠거나 'AI 활용 꺼짐'이 된 기록은 빠진다)
  const ids = [...new Set((msgs.data ?? []).flatMap((m) => m.sources ?? []))];
  const rows = await loadRecords(supabase, ids).catch(() => []);
  const byId = new Map(rows.map((r) => [r.record_id, toSource(r)]));
  return Response.json({
    ...conv.data,
    messages: (msgs.data ?? []).map((m) => ({
      ...m,
      sources: (m.sources ?? []).flatMap((s) => byId.get(s) ?? []),
    })),
  } satisfies ConversationResponse);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const a = await auth(request, params);
  if (!a.supabase) return a.res;
  // 메시지는 외래 키로 함께 지워진다
  const { error } = await a.supabase
    .from('chat_conversation')
    .delete()
    .eq('conversation_id', a.id);
  if (error) {
    console.error('[DELETE /api/chat/conversations/{id}] 실패:', error);
    return errorResponse('INTERNAL_ERROR', '대화를 지우지 못했어요');
  }
  return new Response(null, { status: 204 });
}
