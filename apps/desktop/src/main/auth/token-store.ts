import { app, safeStorage } from 'electron';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refreshTokens, type Tokens } from './web';

const file = () => join(app.getPath('userData'), 'session.bin');
let memory: Tokens | null = null;

export function saveTokens(tokens: Tokens) {
  memory = tokens;
  // OS 암호화를 쓸 수 없으면 파일에 쓰지 않는다 (평문 저장 금지). 이때는 앱을 켤 때마다 다시 로그인한다.
  if (!safeStorage.isEncryptionAvailable()) return;
  writeFileSync(file(), safeStorage.encryptString(JSON.stringify(tokens)));
}

export function loadTokens(): Tokens | null {
  if (memory) return memory;
  try {
    memory = JSON.parse(safeStorage.decryptString(readFileSync(file())));
  } catch {
    memory = null;
  }
  return memory;
}

export function clearTokens() {
  memory = null;
  rmSync(file(), { force: true });
}

let onExpired = () => {};
/** 서버가 로그인을 더는 받아 주지 않아 로그아웃됐을 때 부를 함수 (화면을 로그인 안내로 바꾸는 데 쓴다) */
export function onSessionExpired(listener: () => void) {
  onExpired = listener;
}

/** 서버가 로그인을 거절했다 (웹에서 로그아웃함, refresh token 만료 등). 토큰을 지우고 알린다 */
export function expireSession() {
  clearTokens();
  onExpired();
}

const REFRESH_BEFORE_SECONDS = 60;
let refreshing: Promise<string | null> | null = null;

/**
 * API 요청에 쓸 access token. 만료가 가까우면 갱신하고, 더는 갱신할 수 없으면 로그아웃시키고 null.
 * 네트워크 오류는 토큰을 지우지 않고 throw한다.
 */
export function accessToken(): Promise<string | null> {
  const tokens = loadTokens();
  if (!tokens) return Promise.resolve(null);
  if (tokens.expiresAt - Date.now() / 1000 > REFRESH_BEFORE_SECONDS)
    return Promise.resolve(tokens.accessToken);
  // refresh token은 한 번 쓰면 바뀌므로 동시에 불려도 갱신 요청은 한 번만 보낸다
  refreshing ??= refreshTokens(tokens.refreshToken)
    .then((next) => {
      if (next) saveTokens(next);
      else expireSession();
      return next?.accessToken ?? null;
    })
    .finally(() => (refreshing = null));
  return refreshing;
}
