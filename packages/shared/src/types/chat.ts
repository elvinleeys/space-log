// 물어보기(챗봇) 약속. 테이블은 docs/database.md 'chat_conversation'·'chat_message', API는 apps/web /api/chat

export type ChatRole = 'user' | 'assistant';

export interface ChatConversation {
  conversation_id: string;
  owner_id: string;
  /** 첫 질문 앞부분 */
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  message_id: string;
  conversation_id: string;
  owner_id: string;
  role: ChatRole;
  content: string;
  /** 답의 근거 기록 id (출처 카드) */
  sources: string[];
  created_at: string;
}

/** 출처 카드 한 장 (시안 '챗봇 우주먼지' 출처 버튼: 그룹 색 점 · 제목 · '그룹 · 날짜 · 종류') */
export interface ChatSource {
  record_id: string;
  title: string;
  group_name: string;
  group_color: string | null;
  group_is_default: boolean;
  created_at: string;
  kind: string;
}

/** GET /api/chat/conversations 응답 (최근 대화부터) */
export interface ConversationListResponse {
  conversations: Pick<
    ChatConversation,
    'conversation_id' | 'title' | 'updated_at'
  >[];
}

/** GET /api/chat/conversations/{id} 응답. 출처는 지금도 있는 기록만 */
export interface ConversationResponse {
  conversation_id: string;
  title: string;
  messages: {
    message_id: string;
    role: ChatRole;
    content: string;
    sources: ChatSource[];
  }[];
}

/** 답 끝의 바로가기 (1단계는 챗봇 설정만) */
export type ChatAction = 'settings';

/**
 * POST /api/chat 응답은 줄마다 JSON 하나 (NDJSON). 차례: meta → delta 여러 번 → done (또는 error)
 * - meta: 대화 식별값과 출처 카드 (답보다 먼저)
 * - delta: 답 글의 다음 조각
 * - done: 저장된 답 식별값, 바로가기
 */
export type ChatStreamEvent =
  | { type: 'meta'; conversation_id: string; sources: ChatSource[] }
  | { type: 'delta'; text: string }
  | { type: 'done'; message_id: string | null; action: ChatAction | null }
  | { type: 'error'; message: string };

/**
 * 받은 글 조각을 줄 단위로 나눈다. 마지막 줄이 아직 덜 왔으면 rest로 남겨 다음 조각 앞에 붙인다.
 * 빈 줄은 건너뛴다. JSON으로 읽지 못한 줄은 버린다 (서버가 만든 줄만 온다)
 */
export function splitNdjson(buffer: string): {
  events: ChatStreamEvent[];
  rest: string;
} {
  const lines = buffer.split('\n');
  const rest = lines.pop() ?? '';
  const events: ChatStreamEvent[] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      events.push(JSON.parse(line) as ChatStreamEvent);
    } catch {
      // 깨진 줄은 무시한다
    }
  }
  return { events, rest };
}
