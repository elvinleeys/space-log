import type { ChatAction, ChatReport, ChatSource } from '@space-log/shared';
import type { ChatMaterial } from '@/entities/chat';

/** 이 사용자의 그룹 (의도 판단·꺼진 그룹·AI 추천에 쓴다) */
export interface ChatGroup {
  group_id: string;
  name: string;
  is_default: boolean;
  ai_search_excluded: boolean;
}

/** 질문에 답하는 방법 */
export interface Plan {
  sources: ChatSource[];
  /** 정해 둔 답(FAQ·못 찾음). null이면 stream이나 AI로 답한다 */
  text: string | null;
  /** AI 없이 조금씩 내보내는 답 (기록 하나 분석 기다리기, AI 추천 한 줄씩) */
  stream?: (signal: AbortSignal) => AsyncIterable<string>;
  materials: ChatMaterial[];
  periodLabel?: string;
  /** 묶음 분석 보고서 (서버 계산 부분). AI 답으로 key·points·next를 채운다 */
  report?: ChatReport;
  action: ChatAction | null;
}

export const fixed = (
  text: string,
  action: ChatAction | null = null,
  sources: ChatSource[] = [],
): Plan => ({ sources, text, materials: [], action });
