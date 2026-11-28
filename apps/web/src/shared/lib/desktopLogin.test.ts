import { createHash, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  desktopCallbackUrl,
  desktopCompletePath,
  hashDesktopCode,
  parseDesktopParams,
  verifyPkce,
} from './desktopLogin';

// 데스크톱(apps/desktop/src/main/auth/pkce.ts)과 같은 방식으로 만든 값
const verifier = randomBytes(32).toString('base64url');
const challenge = createHash('sha256').update(verifier).digest('base64url');
const state = randomBytes(16).toString('base64url');

describe('parseDesktopParams', () => {
  it('데스크톱이 만든 값은 통과', () => {
    expect(parseDesktopParams({ port: '51234', challenge, state })).toEqual({
      port: 51234,
      challenge,
      state,
    });
  });
  it.each([
    { port: '80', challenge, state },
    { port: 'abc', challenge, state },
    { port: '51234', challenge: 'short', state },
    { port: '51234', challenge: challenge.slice(0, 42) + '!', state },
    { port: '51234', challenge, state: null },
  ])('잘못된 값은 거절 %#', (v) => expect(parseDesktopParams(v)).toBeNull());
});

describe('verifyPkce', () => {
  it('맞는 verifier만 통과', () => {
    expect(verifyPkce(verifier, challenge)).toBe(true);
    expect(verifyPkce(randomBytes(32).toString('base64url'), challenge)).toBe(
      false,
    );
    expect(verifyPkce('', challenge)).toBe(false);
  });
});

describe('주소', () => {
  const p = { port: 51234, challenge, state };
  it('콜백은 127.0.0.1 + code + state', () => {
    const url = new URL(desktopCallbackUrl(p, 'abc'));
    expect(url.origin).toBe('http://127.0.0.1:51234');
    expect(url.pathname).toBe('/callback');
    expect(url.searchParams.get('code')).toBe('abc');
    expect(url.searchParams.get('state')).toBe(state);
  });
  it('완료 경로는 같은 사이트 상대 경로', () => {
    expect(
      desktopCompletePath(p).startsWith('/auth/desktop/complete?port=51234'),
    ).toBe(true);
  });
  it('코드 해시는 원문과 다르고 일정함', () => {
    expect(hashDesktopCode('abc')).toBe(hashDesktopCode('abc'));
    expect(hashDesktopCode('abc')).not.toBe('abc');
  });
});
