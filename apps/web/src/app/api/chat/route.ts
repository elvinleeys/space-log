// POST /api/chat — 물어보기(챗봇 '우주먼지') 답을 줄마다 JSON(NDJSON)으로 흘려보낸다 (F9, screens/08-chat.md)
// 차례: meta(대화 id·출처 카드) → delta(답 글 조각) 여러 번 → done. 내 기록 안에서만 답한다
import {
  API_ERROR_STATUS,
  type ApiErrorBody,
  type ApiErrorCode,
  type ChatReport,
  type ChatStreamEvent,
} from '@space-log/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  buildUserPrompt,
  HISTORY_TURNS,
  conversationTitle,
  detectIntent,
  splitReportAnswer,
  SYSTEM_PROMPT,
} from '@/entities/chat';
import { embedText } from '@/shared/api/ai/embed';
import { followUpOf, type HistoryRow } from './_lib/followUp';
import { streamAnswer } from '@/shared/api/ai/stream';
import { searchRecords } from '@/shared/api/qdrant';
import { getAuthedClient } from '@/shared/api/supabase/server';
import { analyzePlan } from './_lib/analyzePlan';
import { fixed, type ChatGroup, type Plan } from './_lib/plan';
import {
  loadRecords,
  MATERIAL_LIMIT,
  SOURCE_LIMIT,
  toMaterial,
  toSource,
} from './_lib/records';
import { recommendPlan } from './_lib/recommendPlan';
import { reportPlan } from './_lib/reportPlan';

/** AI가 답을 다 쓰기까지 (잠깐 느려져도 끊기지 않게) */
export const maxDuration = 90;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** 입력창 maxlength와 같음 (시안) */
const QUESTION_MAX = 400;

// 명세 08 문구
const NOT_FOUND =
  '찾는 기록을 찾지 못했어요.\n그룹별 AI 기록 수집 기능이 꺼져 있으면 기록이 수집되지 않을 수 있으니 확인해 주세요.';
const NOT_IN_RECORDS =
  '거기까지는 아직 떠다녀 보지 못했어요.\n기록 넣기, 검색, 그룹 편집에 대해 물어봐 주세요.';
const FAILED = '답을 만들지 못했어요. 잠시 후 다시 시도해 주세요.';

const errorResponse = (code: ApiErrorCode, message: string) =>
  Response.json({ error: { code, message } } satisfies ApiErrorBody, {
    status: API_ERROR_STATUS[code],
  });

export async function POST(request: Request) {
  const authed = await getAuthedClient(request);
  if (!authed) return errorResponse('UNAUTHORIZED', '로그인이 필요해요');
  const { supabase, user } = authed;

  let body: { question?: unknown; conversation_id?: unknown };
  try {
    body = (await request.json()) ?? {};
  } catch {
    return errorResponse('INVALID_INPUT', '요청 본문이 JSON이 아니에요');
  }
  const question =
    typeof body.question === 'string' ? body.question.trim() : '';
  if (!question || question.length > QUESTION_MAX)
    return errorResponse(
      'INVALID_INPUT',
      `질문은 1~${QUESTION_MAX}자로 적어 주세요`,
    );
  const askedId =
    typeof body.conversation_id === 'string' && UUID.test(body.conversation_id)
      ? body.conversation_id
      : null;

  // 대화: 있으면 이어서(이전 질문·답과 그 출처를 함께 쓴다), 없으면 새로 만든다 (RLS로 본인 대화만)
  let conversationId = askedId;
  let history: HistoryRow[] = [];
  if (conversationId) {
    const { data, error } = await supabase
      .from('chat_message')
      .select('role, content, sources')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(HISTORY_TURNS)
      .returns<HistoryRow[]>();
    if (error) return internal('대화 조회', error);
    history = (data ?? []).reverse();
  } else {
    const { data, error } = await supabase
      .from('chat_conversation')
      .insert({ owner_id: user.id, title: conversationTitle(question) })
      .select('conversation_id')
      .single<{ conversation_id: string }>();
    if (error || !data) return internal('대화 만들기', error);
    conversationId = data.conversation_id;
  }
  const saved = await supabase.from('chat_message').insert({
    conversation_id: conversationId,
    owner_id: user.id,
    role: 'user',
    content: question,
  });
  // 남의 대화 id면 외래 키(conversation_id, owner_id)가 막는다
  if (saved.error) return internal('질문 저장', saved.error);

  const cid = conversationId;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: ChatStreamEvent) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
      try {
        const plan = await prepare(supabase, user.id, question, history);
        send({ type: 'meta', conversation_id: cid, sources: plan.sources });
        let answer = '';
        if (plan.text !== null) {
          answer = plan.text;
          send({ type: 'delta', text: answer });
        } else if (plan.stream) {
          for await (const piece of plan.stream(request.signal)) {
            answer += piece;
            send({ type: 'delta', text: piece });
          }
        } else {
          const prompt = buildUserPrompt({
            question,
            materials: plan.materials,
            history: history.map(({ role, content }) => ({ role, content })),
            periodLabel: plan.periodLabel,
            report: plan.report,
          });
          for await (const piece of streamAnswer(
            SYSTEM_PROMPT,
            prompt,
            request.signal,
          )) {
            answer += piece;
            send({ type: 'delta', text: piece });
          }
        }
        // 보고서: AI 답에서 핵심·요약·다음에 해 볼 것을 나눠 서버가 센 부분과 합친다
        const report: ChatReport | null = plan.report
          ? { ...plan.report, ...splitReportAnswer(answer) }
          : null;
        const messageId = await saveAnswer(
          supabase,
          user.id,
          cid,
          answer,
          plan.sources.map((s) => s.record_id),
          report,
        );
        send({
          type: 'done',
          message_id: messageId,
          action: plan.action,
          report,
        });
      } catch (e) {
        // 기록 내용이 섞일 수 있어 오류 종류만 남긴다
        console.error(
          '[POST /api/chat] 답 실패:',
          e instanceof Error ? e.message : e,
        );
        send({ type: 'error', message: FAILED });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    },
  });
}

/**
 * 질문 의도에 맞게 답할 방법을 정한다: FAQ 답 / AI 추천 / 묶음 분석 보고서 / 기록 하나 분석 / 기록 검색
 * (기록 검색은 같은 대화의 앞 답 출처를 이어 쓴다)
 */
async function prepare(
  supabase: SupabaseClient,
  userId: string,
  question: string,
  history: HistoryRow[],
): Promise<Plan> {
  const { data: groupRows, error } = await supabase
    .from('record_group')
    .select('group_id, name, is_default, ai_search_excluded')
    .returns<ChatGroup[]>();
  if (error) throw error;
  const groups = groupRows ?? [];
  const offGroups = groups.filter((g) => g.ai_search_excluded);
  const follow = followUpOf(history);

  const intent = detectIntent(
    question,
    groups.map((g) => g.name),
  );
  if (intent.kind === 'faq') return fixed(intent.answer, intent.act);
  if (intent.kind === 'recommend') return recommendPlan(supabase, groups);
  if (intent.kind === 'report') return reportPlan(supabase, intent, groups);
  if (intent.kind === 'analyze') {
    // 직전 답의 출처 ('이 기록'): 가장 최근 답 하나만 본다
    const last = [...history].reverse().find((h) => h.role === 'assistant');
    const plan = await analyzePlan(
      supabase,
      question,
      intent,
      last?.sources ?? [],
    );
    if (plan) return plan;
  }
  const wantFind = intent.kind === 'search' && intent.wantFind;

  // 이어 묻기: 직전 질문을 붙여 '이것'·'그거' 같은 질문도 맥락으로 찾고, 앞 답의 출처를 재료에 더한다
  const vector = await embedText(
    follow.lastQuestion ? `${follow.lastQuestion}\n${question}` : question,
  );
  const found = await searchRecords(
    vector,
    userId,
    offGroups.map((g) => g.group_id),
  );
  // 출처 카드는 이번 검색 결과가 먼저, 앞 답의 출처는 그 뒤 (주제가 바뀌면 검색 결과가 앞선다)
  const ids = [...new Set([...found, ...follow.sourceIds])];
  // 가공이 끝난 기록만 (벡터는 가공 뒤에 생긴다, 2026-11-30 결정). 꺼진 그룹·지운 기록은 loadRecords가 뺀다
  const rows = (await loadRecords(supabase, ids))
    .filter((r) => r.status === 'done')
    .slice(0, MATERIAL_LIMIT);
  if (!rows.length) {
    if (!wantFind) return fixed(NOT_IN_RECORDS);
    const names = offGroups.map((g) => `‘${g.name}’`).join(', ');
    return names
      ? fixed(`${NOT_FOUND}\n지금 꺼져 있는 그룹: ${names}`, 'settings')
      : fixed(NOT_FOUND);
  }
  return {
    sources: rows.slice(0, SOURCE_LIMIT).map(toSource),
    text: null,
    materials: rows.map(toMaterial),
    action: null,
  };
}

async function saveAnswer(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
  content: string,
  sources: string[],
  report: ChatReport | null,
): Promise<string | null> {
  const { data, error } = await supabase
    .from('chat_message')
    .insert({
      conversation_id: conversationId,
      owner_id: userId,
      role: 'assistant',
      content: content || FAILED,
      sources,
      report,
    })
    .select('message_id')
    .single<{ message_id: string }>();
  await supabase
    .from('chat_conversation')
    .update({ updated_at: new Date().toISOString() })
    .eq('conversation_id', conversationId);
  if (error) {
    console.error('[POST /api/chat] 답 저장 실패:', error.message);
    return null;
  }
  return data?.message_id ?? null;
}

function internal(step: string, error: unknown) {
  console.error(`[POST /api/chat] ${step} 실패:`, error);
  return errorResponse('INTERNAL_ERROR', '잠시 후 다시 시도해 주세요');
}
