// shortcut: 화면만 있는 임시 상태다 (키는 브라우저 메모리에만 있고 새로 고치면 사라진다), 키 발급 API와 MCP 서버가 생기면 서버 데이터로 바꾼다
export interface AiKey {
  id: string;
  name: string;
  /** 만든 날 (예: 11월 29일) */
  createdAt: string;
  /** 마지막 사용. 아직 쓰지 않았으면 null */
  lastUsedAt: string | null;
}

/** 시안의 예시 키. 실제 키가 아니다 */
export const SAMPLE_KEY = 'sl_7Qm2vR9cXk4TzB8nWp3L';
/** 정해지지 않은 값은 시안처럼 자리 표시로 둔다 (시안 '개발자 확인 필요') */
export const SERVER_URL = '{서버 주소}';
export const HEADER_NAME = '{헤더 이름}';

export function newKey(name: string, count: number): AiKey {
  const now = new Date();
  return {
    id: crypto.randomUUID(),
    name: name.trim() || `연결 키 ${count + 1}`,
    createdAt: `${now.getMonth() + 1}월 ${now.getDate()}일`,
    lastUsedAt: null,
  };
}
