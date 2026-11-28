// 데스크톱 앱 로그인 약속 (apps/desktop/src/main/auth의 loopback·PKCE와 같은 값 이름·형식)
import { createHash, randomBytes } from 'node:crypto';

const BASE64URL = /^[A-Za-z0-9_-]+$/;

export interface DesktopLoginParams {
  port: number;
  /** SHA-256(verifier)의 base64url (S256) */
  challenge: string;
  state: string;
}

/** 데스크톱이 로그인 페이지에 넘기는 port·challenge·state 검증. 하나라도 틀리면 null */
export function parseDesktopParams(input: {
  port?: string | null;
  challenge?: string | null;
  state?: string | null;
}): DesktopLoginParams | null {
  const port = Number(input.port);
  const { challenge, state } = input;
  if (!Number.isInteger(port) || port < 1024 || port > 65535) return null;
  // S256 challenge는 32바이트 해시의 base64url이라 43자
  if (!challenge || challenge.length !== 43 || !BASE64URL.test(challenge))
    return null;
  if (
    !state ||
    state.length < 16 ||
    state.length > 128 ||
    !BASE64URL.test(state)
  )
    return null;
  return { port, challenge, state };
}

/** 로그인 뒤 코드를 발급하는 경로. 로그인 화면의 next로 넘겨 이메일·Google 어느 쪽이든 끝나면 여기로 온다 */
export function desktopCompletePath(p: DesktopLoginParams): string {
  const q = new URLSearchParams({
    port: String(p.port),
    challenge: p.challenge,
    state: p.state,
  });
  return `/auth/desktop/complete?${q}`;
}

/** 데스크톱 임시 서버 주소. 127.0.0.1로만 보낸다 */
export function desktopCallbackUrl(
  p: DesktopLoginParams,
  code: string,
): string {
  const q = new URLSearchParams({ code, state: p.state });
  return `http://127.0.0.1:${p.port}/callback?${q}`;
}

const sha256Base64Url = (value: string) =>
  createHash('sha256').update(value).digest('base64url');

export const newDesktopCode = () => randomBytes(32).toString('base64url');

/** DB에는 코드 원문 대신 이 해시를 둔다 */
export const hashDesktopCode = (code: string) => sha256Base64Url(code);

/** PKCE S256: SHA-256(verifier) = challenge */
export function verifyPkce(verifier: string, challenge: string): boolean {
  if (
    !verifier ||
    verifier.length < 43 ||
    verifier.length > 128 ||
    !BASE64URL.test(verifier)
  )
    return false;
  return sha256Base64Url(verifier) === challenge;
}

export const DESKTOP_CODE_TTL_MS = 60 * 1000;
