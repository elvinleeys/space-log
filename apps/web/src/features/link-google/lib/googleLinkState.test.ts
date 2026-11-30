import { describe, expect, it } from 'vitest';
import { googleLinkState } from './googleLinkState';

describe('googleLinkState', () => {
  it('이메일로 가입했고 Google이 없으면 unlinked', () => {
    expect(
      googleLinkState({
        app_metadata: { provider: 'email' },
        identities: [{ provider: 'email' }],
      }),
    ).toBe('unlinked');
  });

  it('이메일로 가입했고 Google을 연결했으면 linked', () => {
    expect(
      googleLinkState({
        app_metadata: { provider: 'email' },
        identities: [{ provider: 'email' }, { provider: 'google' }],
      }),
    ).toBe('linked');
  });

  it('Google로 가입했거나 로그인 정보가 없으면 hidden', () => {
    expect(
      googleLinkState({
        app_metadata: { provider: 'google' },
        identities: [{ provider: 'google' }],
      }),
    ).toBe('hidden');
    expect(googleLinkState(null)).toBe('hidden');
  });
});
