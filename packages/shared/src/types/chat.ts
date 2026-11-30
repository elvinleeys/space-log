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
  /** '기록으로 저장'으로 만든 chat 기록. 지우면 null */
  saved_record_id: string | null;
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
    saved_record_id: string | null;
    report: ChatReport | null;
  }[];
}

/** 묶음 분석 보고서 (docs/database.md '묶음 분석 보고서 양식'). 개수·목록·낱말은 서버 계산, key·points·next는 AI */
export interface ChatReport {
  title: string;
  intro: string;
  overview: string[];
  groups: { name: string; count: number; items: string[] }[];
  words: { word: string; count: number }[];
  /** 요약 창 핵심 1줄 */
  key: string;
  /** 요약 창 요약 3개 */
  points: string[];
  /** 다음에 해 볼 것 */
  next: string[];
}

/**
 * 답 끝의 바로가기 (시안 '챗봇 우주먼지' acts). 버튼 글: 기록 넣기 열기 · 분류 안 된 기록 보기 · 검색창으로 가기 ·
 * 이번 주 기록 보기 · 전체 기간으로 보기 · Space로 보기 · 챗봇 설정 바로가기
 */
export const CHAT_ACTIONS = [
  'add',
  'unsorted',
  'search',
  'week',
  'all',
  'space',
  'settings',
] as const;
export type ChatAction = (typeof CHAT_ACTIONS)[number];

/** POST /api/chat/messages/{id}/record 응답 */
export interface SaveChatRecordResponse {
  record_id: string;
}

/**
 * 챗봇 답 글을 AI 정리글 양식으로 바꾼다 ('기록으로 저장', docs/database.md 챗봇 답 기록).
 * '·'로 시작하지 않는 줄을 이어 붙인 글 = 핵심 1줄, '·'로 시작하는 줄 = 요약 (최대 3개).
 * FAQ 답처럼 요약 줄이 없으면 key_points는 빈 배열
 */
export function chatAnswerToSummary(content: string): {
  one_line: string;
  key_points: string[];
} {
  const POINT = /^[·•]\s*/;
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return {
    one_line: lines.filter((l) => !POINT.test(l)).join(' '),
    key_points: lines
      .filter((l) => POINT.test(l))
      .map((l) => l.replace(POINT, ''))
      .filter(Boolean)
      .slice(0, 3),
  };
}

/** chat 기록 제목 (시안: '우주먼지 답변 · ' + 질문 앞 20자) */
export const chatRecordTitle = (question: string) =>
  `우주먼지 답변 · ${question.trim().slice(0, 20)}`;

/**
 * POST /api/chat 응답은 줄마다 JSON 하나 (NDJSON). 차례: meta → delta 여러 번 → done (또는 error)
 * - meta: 대화 식별값과 출처 카드 (답보다 먼저)
 * - delta: 답 글의 다음 조각
 * - done: 저장된 답 식별값, 바로가기, 묶음 분석 보고서(있을 때)
 */
export type ChatStreamEvent =
  | { type: 'meta'; conversation_id: string; sources: ChatSource[] }
  | { type: 'delta'; text: string }
  | {
      type: 'done';
      message_id: string | null;
      action: ChatAction | null;
      report?: ChatReport | null;
    }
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
