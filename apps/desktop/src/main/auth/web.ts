// 실제 웹(apps/web) 로그인 연결. 약속은 docs/spec/screens/02-login.md '데스크톱 흐름'
// 배포된 웹 (Vercel, main 브랜치). .env 파일은 커밋하지 않는 규칙이라 주소를 여기에 둔다
const DEPLOYED_WEB_URL = 'https://web-ten-delta-98.vercel.app';

// 실행할 때 환경변수 → 빌드할 때 환경변수 MAIN_VITE_WEB_URL → 설치본(production 빌드)은 배포 웹, 개발 실행은 로컬 웹
export const WEB_URL =
  process.env.SPACELOG_WEB_URL ??
  import.meta.env.MAIN_VITE_WEB_URL ??
  (import.meta.env.PROD ? DEPLOYED_WEB_URL : 'http://localhost:3000');

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  /** access token 만료 시각 (초 단위 Unix 시간) */
  expiresAt: number;
}

/** 브라우저로 열 로그인 페이지 주소. 포트, 확인값, state를 넘긴다 */
export function loginPageUrl(p: {
  port: number;
  challenge: string;
  state: string;
}): string {
  const q = new URLSearchParams({
    port: String(p.port),
    challenge: p.challenge,
    state: p.state,
  });
  return `${WEB_URL}/login?${q}`;
}

function post(path: string, body: unknown): Promise<Response> {
  return fetch(`${WEB_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/** 서버 응답에서 토큰만 꺼낸다. 모양이 다르면 throw */
async function tokensFrom(res: Response): Promise<Tokens> {
  const t: Partial<Tokens> = await res.json();
  if (
    typeof t.accessToken !== 'string' ||
    typeof t.refreshToken !== 'string' ||
    typeof t.expiresAt !== 'number'
  )
    throw new Error('토큰 응답 형식이 달라요');
  return {
    accessToken: t.accessToken,
    refreshToken: t.refreshToken,
    expiresAt: t.expiresAt,
  };
}

/** 일회용 코드와 PKCE 검증값을 토큰으로 바꾼다 */
export async function exchangeCode(
  code: string,
  verifier: string,
): Promise<Tokens> {
  const res = await post('/api/auth/desktop/token', { code, verifier });
  if (!res.ok) throw new Error(`토큰 교환 실패 (${res.status})`);
  return tokensFrom(res);
}

/** 토큰 갱신. refresh token이 더는 쓸 수 없으면(401) null */
export async function refreshTokens(
  refreshToken: string,
): Promise<Tokens | null> {
  const res = await post('/api/auth/desktop/refresh', { refreshToken });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`토큰 갱신 실패 (${res.status})`);
  return tokensFrom(res);
}
