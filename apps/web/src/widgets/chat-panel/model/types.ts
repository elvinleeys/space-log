import type { ChatAction, ChatSource } from '@space-log/shared';

/** 화면에 그리는 말풍선 하나 */
export interface ChatBubble {
  key: string;
  role: 'user' | 'assistant';
  text: string;
  sources: ChatSource[];
  action: ChatAction | null;
  /** 답을 받는 중 */
  streaming?: boolean;
  /** 답을 만들지 못함 (오류 글) */
  failed?: boolean;
}

export const GREETING = '안녕하세요, 우주먼지예요.\n무엇을 찾고 있나요?';
