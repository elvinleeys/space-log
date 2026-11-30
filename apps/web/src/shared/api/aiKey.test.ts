import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const { generateAiKey, hashAiKey, looksLikeAiKey } = await import('./aiKey');

describe('연결 키', () => {
  it('sl_ + 영문·숫자 20자, 해시는 원문의 sha256', () => {
    const { plain, hash } = generateAiKey();
    expect(plain).toMatch(/^sl_[A-Za-z0-9]{20}$/);
    expect(hash).toBe(hashAiKey(plain));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(looksLikeAiKey(plain)).toBe(true);
  });

  it('매번 다른 키, 모양이 다르면 거른다', () => {
    expect(generateAiKey().plain).not.toBe(generateAiKey().plain);
    expect(looksLikeAiKey('sl_short')).toBe(false);
    expect(looksLikeAiKey('Bearer sl_7Qm2vR9cXk4TzB8nWp3L')).toBe(false);
  });
});
