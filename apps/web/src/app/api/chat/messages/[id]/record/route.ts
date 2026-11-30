// POST /api/chat/messages/{id}/record — 챗봇 답을 '기록으로 저장' (chat 기록, 분류 안 된 기록)
// DELETE — 저장 취소: 기록 삭제 절차로 그 기록을 지운다 (docs/database.md 챗봇 답 기록)
import {
  API_ERROR_STATUS,
  chatAnswerToSummary,
  chatRecordTitle,
  type ApiErrorBody,
  type ApiErrorCode,
  type SaveChatRecordResponse,
} from '@space-log/shared';
import { removeRecords } from '@/shared/api/removeRecords';
import { getAuthedClient } from '@/shared/api/supabase/server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const errorResponse = (code: ApiErrorCode, message: string) =>
  Response.json({ error: { code, message } } satisfies ApiErrorBody, {
    status: API_ERROR_STATUS[code],
  });

interface AnswerRow {
  message_id: string;
  conversation_id: string;
  role: string;
  content: string;
  sources: string[];
  saved_record_id: string | null;
  created_at: string;
}

/** 로그인 확인 + 본인 답 메시지 (RLS로 남의 메시지는 보이지 않는다) */
async function answerOf(request: Request, params: Promise<{ id: string }>) {
  const authed = await getAuthedClient(request);
  if (!authed)
    return { res: errorResponse('UNAUTHORIZED', '로그인이 필요해요') };
  const { id } = await params;
  const notFound = errorResponse('RECORD_NOT_FOUND', '답을 찾을 수 없어요');
  if (!UUID.test(id)) return { res: notFound };
  const { data, error } = await authed.supabase
    .from('chat_message')
    .select(
      'message_id, conversation_id, role, content, sources, saved_record_id, created_at',
    )
    .eq('message_id', id)
    .maybeSingle<AnswerRow>();
  if (error) {
    console.error('[/api/chat/messages/{id}/record] 조회 실패:', error);
    return { res: errorResponse('INTERNAL_ERROR', '답을 불러오지 못했어요') };
  }
  if (!data || data.role !== 'assistant') return { res: notFound };
  return { supabase: authed.supabase, userId: authed.user.id, answer: data };
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const a = await answerOf(request, params);
  if (!a.supabase) return a.res;
  const { supabase, userId, answer } = a;
  if (answer.saved_record_id)
    return errorResponse('CHAT_ALREADY_SAVED', '이미 기록으로 저장한 답이에요');

  // 제목에 쓸 질문: 같은 대화에서 이 답 바로 앞의 질문
  const [question, group] = await Promise.all([
    supabase
      .from('chat_message')
      .select('content')
      .eq('conversation_id', answer.conversation_id)
      .eq('role', 'user')
      .lte('created_at', answer.created_at)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle<{ content: string }>(),
    supabase
      .from('record_group')
      .select('group_id')
      .eq('is_default', true)
      .maybeSingle<{ group_id: string }>(),
  ]);
  if (question.error || group.error || !group.data) {
    console.error(
      '[POST /api/chat/messages/{id}/record] 조회 실패:',
      question.error ?? group.error ?? '기본 그룹 없음',
    );
    return errorResponse('INTERNAL_ERROR', '기록으로 저장하지 못했어요');
  }

  const summary = chatAnswerToSummary(answer.content);
  // 검색 색인(Qdrant)에는 넣지 않는다: 챗봇이 예전 자기 답을 근거로 다시 쓰지 않게 (2026-11-30 결정)
  const { data: rec, error: insErr } = await supabase
    .from('information_record')
    .insert({
      owner_id: userId,
      group_id: group.data.group_id,
      record_type: 'chat',
      title: chatRecordTitle(question.data?.content ?? ''),
      collected_from: 'web',
      status: 'done',
      analysis_status: 'done',
      analyzed_at: new Date().toISOString(),
      summary: summary.one_line,
      summary_detail: { ...summary, sources: answer.sources ?? [] },
    })
    .select('record_id')
    .single<{ record_id: string }>();
  if (insErr || !rec) {
    console.error('[POST /api/chat/messages/{id}/record] 저장 실패:', insErr);
    return errorResponse('INTERNAL_ERROR', '기록으로 저장하지 못했어요');
  }
  const { error: updErr } = await supabase
    .from('chat_message')
    .update({ saved_record_id: rec.record_id })
    .eq('message_id', answer.message_id);
  if (updErr) {
    // 표시를 못 남기면 다시 눌러 중복이 생기므로 만든 기록을 되돌린다
    console.error('[POST /api/chat/messages/{id}/record] 표시 실패:', updErr);
    await removeRecords(supabase, [rec.record_id]);
    return errorResponse('INTERNAL_ERROR', '기록으로 저장하지 못했어요');
  }
  return Response.json(
    { record_id: rec.record_id } satisfies SaveChatRecordResponse,
    { status: 201 },
  );
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const a = await answerOf(request, params);
  if (!a.supabase) return a.res;
  const { supabase, answer } = a;
  if (answer.saved_record_id) {
    // 기록 삭제 절차(deleting → Qdrant → Storage → DB). 지워지면 외래 키가 saved_record_id를 비운다
    const res = await removeRecords(supabase, [answer.saved_record_id]);
    if (!res.ok) {
      console.error(
        `[DELETE /api/chat/messages/{id}/record] ${res.step} 실패:`,
        res.error,
      );
      return errorResponse('INTERNAL_ERROR', '저장을 취소하지 못했어요');
    }
  }
  return new Response(null, { status: 204 });
}
