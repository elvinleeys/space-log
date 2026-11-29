// prompt에 비밀값(키·토큰·비밀번호 값)이 들어 있는지. 들어 있으면 그 prompt는 문서에 기록하지 않는다 (record.mjs)
// 가리지 않고 통째로 빼는 이유: 규칙이 놓친 조각이 남지 않게

const PATTERNS = [
  // SECRET·KEY·TOKEN·PASSWORD·PRIVATE가 들어간 이름에 8자 이상 값 (WORKER_SECRET=..., apiKey: ...)
  /\b[\w-]*(secret|key|token|password|passwd|private)[\w-]*\s*[=:]\s*["']?[^\s"'`*]{8,}/i,
  // 32자 이상 16진수 (난수 비밀값·해시)
  /\b[0-9a-f]{32,}\b/i,
  // OpenAI 등 'sk-' 키
  /\bsk-[A-Za-z0-9_-]{16,}/,
  // JWT (Supabase 키 등)
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./,
];

export const looksSecret = (text) => PATTERNS.some((p) => p.test(text));
