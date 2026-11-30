import {
  splitNdjson,
  type ApiErrorBody,
  type ChatStreamEvent,
  type ConversationListResponse,
  type ConversationResponse,
  type SaveChatRecordResponse,
} from '@space-log/shared';

/**
 * 질문을 보내고 답을 받는 대로 onEvent로 넘긴다 (POST /api/chat, 줄마다 JSON).
 * 요청 자체가 거절되면 error 사건 하나로 알린다
 */
export async function askChat(
  question: string,
  conversationId: string | null,
  onEvent: (e: ChatStreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, conversation_id: conversationId }),
      signal,
    });
  } catch {
    if (!signal?.aborted)
      onEvent({ type: 'error', message: '서버에 연결하지 못했어요' });
    return;
  }
  if (!res.ok || !res.body) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    onEvent({
      type: 'error',
      message:
        body?.error?.message ??
        '답을 만들지 못했어요. 잠시 후 다시 시도해 주세요.',
    });
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const out = splitNdjson(rest + decoder.decode(value, { stream: true }));
      rest = out.rest;
      out.events.forEach(onEvent);
    }
    splitNdjson(rest + '\n').events.forEach(onEvent);
  } catch {
    if (!signal?.aborted)
      onEvent({ type: 'error', message: '답을 받다가 연결이 끊겼어요' });
  }
}

export async function fetchConversations(): Promise<
  ConversationListResponse['conversations']
> {
  const res = await fetch('/api/chat/conversations');
  if (!res.ok) return [];
  return ((await res.json()) as ConversationListResponse).conversations;
}

export async function fetchConversation(
  id: string,
): Promise<ConversationResponse | null> {
  const res = await fetch(`/api/chat/conversations/${encodeURIComponent(id)}`);
  return res.ok ? ((await res.json()) as ConversationResponse) : null;
}

export async function removeConversation(id: string): Promise<boolean> {
  const res = await fetch(`/api/chat/conversations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return res.ok;
}

/** '기록으로 저장' (POST /api/chat/messages/{id}/record). 실패하면 화면에 띄울 문구 */
export async function saveAnswer(
  messageId: string,
): Promise<{ ok: true; recordId: string } | { ok: false; message: string }> {
  try {
    const res = await fetch(
      `/api/chat/messages/${encodeURIComponent(messageId)}/record`,
      { method: 'POST' },
    );
    if (res.ok)
      return {
        ok: true,
        recordId: ((await res.json()) as SaveChatRecordResponse).record_id,
      };
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    return {
      ok: false,
      message: body?.error?.message ?? '기록으로 저장하지 못했어요',
    };
  } catch {
    return { ok: false, message: '서버에 연결하지 못했어요' };
  }
}

/** 저장 취소 (DELETE /api/chat/messages/{id}/record) */
export async function unsaveAnswer(messageId: string): Promise<boolean> {
  try {
    const res = await fetch(
      `/api/chat/messages/${encodeURIComponent(messageId)}/record`,
      { method: 'DELETE' },
    );
    return res.ok;
  } catch {
    return false;
  }
}
