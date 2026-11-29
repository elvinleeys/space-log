import { afterEach, describe, expect, it, vi } from 'vitest';
import { exchangeCode, loginPageUrl, refreshTokens, WEB_URL } from './web';

const tokens = { accessToken: 'a', refreshToken: 'r', expiresAt: 123 };
const respond = (status: number, body: unknown) =>
  vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json(body, { status }),
  );

afterEach(() => vi.unstubAllGlobals());

describe('웹 로그인 연결', () => {
  it('로그인 주소에 port, challenge, state를 넘긴다', () => {
    const url = new URL(
      loginPageUrl({ port: 5000, challenge: 'c', state: 's' }),
    );
    expect(url.origin + url.pathname).toBe(`${WEB_URL}/login`);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      port: '5000',
      challenge: 'c',
      state: 's',
    });
  });

  it('코드와 검증값을 보내 토큰을 받는다', async () => {
    const fetchMock = respond(200, { ...tokens, extra: 'x' });
    vi.stubGlobal('fetch', fetchMock);
    expect(await exchangeCode('code', 'verifier')).toEqual(tokens);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${WEB_URL}/api/auth/desktop/token`);
    expect(JSON.parse(init.body as string)).toEqual({
      code: 'code',
      verifier: 'verifier',
    });
  });

  it('코드가 틀리면(400) 실패한다', async () => {
    vi.stubGlobal('fetch', respond(400, { error: { code: 'INVALID_CODE' } }));
    await expect(exchangeCode('code', 'verifier')).rejects.toThrow();
  });

  it('토큰 모양이 다르면 실패한다', async () => {
    vi.stubGlobal('fetch', respond(200, { accessToken: 'a' }));
    await expect(exchangeCode('code', 'verifier')).rejects.toThrow();
  });

  it('갱신: 새 토큰을 받고, 401이면 null, 그 밖의 오류는 실패한다', async () => {
    vi.stubGlobal('fetch', respond(200, tokens));
    expect(await refreshTokens('r')).toEqual(tokens);
    vi.stubGlobal('fetch', respond(401, {}));
    expect(await refreshTokens('r')).toBeNull();
    vi.stubGlobal('fetch', respond(500, {}));
    await expect(refreshTokens('r')).rejects.toThrow();
  });
});
