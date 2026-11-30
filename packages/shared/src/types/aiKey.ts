// AI 연결(MCP) 연결 키. 테이블은 docs/database.md 'ai_connect_key'

export interface AiConnectKey {
  key_id: string;
  owner_id: string;
  name: string;
  created_at: string;
  /** 마지막으로 쓴 시각. 한 번도 안 썼으면 null (화면 '사용 전') */
  last_used_at: string | null;
}

/** 계정마다 만들 수 있는 연결 키 수 (2026-11-30 결정) */
export const AI_KEY_LIMIT = 5;
/** Claude에 넣는 인증 헤더 이름 (2026-11-30 결정) */
export const AI_KEY_HEADER = 'x-api-key';
/** 키 앞부분 (이미지 'sl_…') */
export const AI_KEY_PREFIX = 'sl_';
