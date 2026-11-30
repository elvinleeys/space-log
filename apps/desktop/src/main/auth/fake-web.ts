// 개발용 가짜 웹 로그인. 웹 서버 없이 수집앱만 띄울 때 SPACELOG_FAKE_LOGIN=1로 켠다 (설치한 앱에서는 켜지지 않는다). 실제 연결은 web.ts
import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomBytes } from 'node:crypto';
import logo from '../../../../../docs/design/logo/spacelog-logo.svg?raw';
import { challengeFor } from './pkce';
import type { Tokens } from './web';

// 가짜 로그인 페이지가 내준 코드와, 그때 받은 확인값
const issued = new Map<string, string>();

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
  return `http://127.0.0.1:${p.port}/fake-login?${q}`;
}

/** 임시 서버가 대신 내주는 가짜 로그인 페이지. 실제로는 웹의 로그인 페이지가 이 자리를 맡는다 */
export function handleFakeLogin(
  _req: IncomingMessage,
  res: ServerResponse,
  url: URL,
): boolean {
  if (url.pathname !== '/fake-login') return false;
  const code = randomBytes(16).toString('base64url');
  issued.set(code, url.searchParams.get('challenge') ?? '');
  const callback = `/callback?${new URLSearchParams({ code, state: url.searchParams.get('state') ?? '' })}`;
  res.end(
    `<!doctype html><meta charset="utf-8"><title>Spacelog 로그인 (가짜)</title>` +
      `<div style="background:#000;padding:16px;display:inline-block">${logo}</div>` +
      `<p>개발용 가짜 로그인 페이지예요. 실제로는 Spacelog 웹의 로그인 페이지가 열려요.</p>` +
      `<p><a href="${callback}">로그인</a></p>`,
  );
  return true;
}

/** 일회용 코드와 PKCE 검증값을 토큰으로 바꾼다 */
export async function exchangeCode(
  code: string,
  verifier: string,
): Promise<Tokens> {
  const challenge = issued.get(code);
  issued.delete(code);
  if (!challenge || challengeFor(verifier) !== challenge)
    throw new Error('코드 확인 실패');
  return {
    accessToken: `fake-access-${code}`,
    refreshToken: `fake-refresh-${code}`,
    expiresAt: Number.MAX_SAFE_INTEGER, // 가짜 토큰은 갱신하지 않는다
  };
}
