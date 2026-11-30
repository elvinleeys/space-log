import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tokens } from './web';

const userData = mkdtempSync(join(tmpdir(), 'spacelog-test-'));
vi.mock('electron', () => ({
  app: { getPath: () => userData },
  safeStorage: {
    isEncryptionAvailable: () => true,
    encryptString: (s: string) => Buffer.from(s),
    decryptString: (b: Buffer) => b.toString(),
  },
}));
const refreshTokens = vi.fn<(refreshToken: string) => Promise<Tokens | null>>();
vi.mock('./web', () => ({ refreshTokens }));

const { accessToken, clearTokens, loadTokens, onSessionExpired, saveTokens } =
  await import('./token-store');

const now = () => Math.floor(Date.now() / 1000);
const fresh = {
  accessToken: 'new',
  refreshToken: 'r2',
  expiresAt: now() + 3600,
};

beforeEach(() => {
  clearTokens();
  refreshTokens.mockReset();
});

describe('accessToken', () => {
  it('로그인하지 않았으면 null', async () => {
    expect(await accessToken()).toBeNull();
  });

  it('만료가 멀면 갱신하지 않는다', async () => {
    saveTokens({
      accessToken: 'a',
      refreshToken: 'r',
      expiresAt: now() + 3600,
    });
    expect(await accessToken()).toBe('a');
    expect(refreshTokens).not.toHaveBeenCalled();
  });

  it('만료가 가까우면 갱신해 저장하고, 동시에 불려도 한 번만 갱신한다', async () => {
    saveTokens({ accessToken: 'a', refreshToken: 'r', expiresAt: now() + 30 });
    refreshTokens.mockResolvedValue(fresh);
    expect(await Promise.all([accessToken(), accessToken()])).toEqual([
      'new',
      'new',
    ]);
    expect(refreshTokens).toHaveBeenCalledTimes(1);
    expect(refreshTokens).toHaveBeenCalledWith('r');
    expect(loadTokens()).toEqual(fresh);
  });

  it('갱신할 수 없으면(401) 로그아웃된다', async () => {
    saveTokens({ accessToken: 'a', refreshToken: 'r', expiresAt: now() - 1 });
    refreshTokens.mockResolvedValue(null);
    const expired = vi.fn();
    onSessionExpired(expired);
    expect(await accessToken()).toBeNull();
    expect(loadTokens()).toBeNull();
    // 화면이 로그인 안내로 바뀌도록 알린다
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it('네트워크 오류면 토큰을 지우지 않는다', async () => {
    saveTokens({ accessToken: 'a', refreshToken: 'r', expiresAt: now() - 1 });
    refreshTokens.mockRejectedValue(new Error('offline'));
    await expect(accessToken()).rejects.toThrow();
    expect(loadTokens()?.refreshToken).toBe('r');
  });
});
