import type { ChatAction, ChatReport, ChatSource } from '@space-log/shared';

/** 화면에 그리는 말풍선 하나 */
export interface ChatBubble {
  key: string;
  role: 'user' | 'assistant';
  text: string;
  sources: ChatSource[];
  action: ChatAction | null;
  /** 저장된 답 메시지 id. 있어야 '기록으로 저장'을 누를 수 있다 (인사·오류 답은 없음) */
  messageId?: string | null;
  /** '기록으로 저장'으로 만든 기록 */
  savedRecordId?: string | null;
  /** 묶음 분석 보고서 (있으면 긴 답: 196px에서 자르고 '새 창으로 보기') */
  report?: ChatReport | null;
  /** 답을 받는 중 */
  streaming?: boolean;
  /** 답을 만들지 못함 (오류 글) */
  failed?: boolean;
}

export const GREETING = '안녕하세요, 우주먼지예요.\n무엇을 찾고 있나요?';

/** 바로가기 버튼 글 (시안 acts) */
export const ACTION_LABEL: Record<ChatAction, string> = {
  add: '기록 넣기 열기',
  unsorted: '분류 안 된 기록 보기',
  search: '검색창으로 가기',
  week: '이번 주 기록 보기',
  all: '전체 기간으로 보기',
  space: 'Space로 보기',
  settings: '챗봇 설정 바로가기',
};

/** 길잡이가 날아갈 자리: 화면 좌표 + 어느 바로가기의 버튼인지 */
export interface GuideSpot {
  action: ChatAction;
  x: number;
  y: number;
}

/** 길잡이가 날아간 뒤 답 끝에 붙는 줄 (시안) */
export const GUIDE_LINE = '\n제가 그 옆에 가 있을게요.';
