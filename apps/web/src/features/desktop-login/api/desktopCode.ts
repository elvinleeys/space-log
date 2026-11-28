import 'server-only';
import {
  createAdminClient,
  createStatelessClient,
} from '@/shared/api/supabase/server';
import {
  DESKTOP_CODE_TTL_MS,
  hashDesktopCode,
  newDesktopCode,
  verifyPkce,
} from '@/shared/lib/desktopLogin';

export interface DesktopTokens {
  accessToken: string;
  refreshToken: string;
  /** access token 만료 시각 (초 단위 Unix 시간) */
  expiresAt: number;
}

/** 로그인한 사용자에게 데스크톱용 일회용 코드를 발급한다 (60초, 해시만 저장) */
export async function issueDesktopCode(
  userId: string,
  challenge: string,
): Promise<string> {
  const code = newDesktopCode();
  const admin = createAdminClient();
  // 만료된 코드는 발급할 때 함께 치운다
  await admin
    .from('desktop_login_code')
    .delete()
    .lt('expires_at', new Date().toISOString());
  const { error } = await admin.from('desktop_login_code').insert({
    code_hash: hashDesktopCode(code),
    user_id: userId,
    code_challenge: challenge,
    expires_at: new Date(Date.now() + DESKTOP_CODE_TTL_MS).toISOString(),
  });
  if (error) throw new Error(`데스크톱 코드 발급 실패: ${error.message}`);
  return code;
}

/**
 * 코드 + PKCE 검증값을 토큰으로 바꾼다. 코드는 확인 결과와 상관없이 한 번 쓰면 지운다.
 * 웹 세션 토큰을 넘기지 않고 웹과 별개의 새 세션을 만든다 (토큰 교체가 서로 끊기지 않게)
 */
export async function exchangeDesktopCode(
  code: string,
  verifier: string,
): Promise<DesktopTokens | null> {
  if (!code || !verifier) return null;
  const admin = createAdminClient();
  const { data: row } = await admin
    .from('desktop_login_code')
    .delete()
    .eq('code_hash', hashDesktopCode(code))
    .select('user_id, code_challenge, expires_at')
    .maybeSingle();
  if (
    !row ||
    new Date(row.expires_at).getTime() < Date.now() ||
    !verifyPkce(verifier, row.code_challenge)
  )
    return null;

  const { data: user } = await admin.auth.admin.getUserById(row.user_id);
  const email = user.user?.email;
  if (!email) return null;
  // 메일을 보내지 않고 서버 안에서만 로그인 링크를 만들어 바로 세션으로 바꾼다
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  });
  if (linkError || !link.properties?.hashed_token) {
    console.error('데스크톱 세션 링크 실패', linkError?.message);
    return null;
  }
  const { data: verified, error } =
    await createStatelessClient().auth.verifyOtp({
      type: 'magiclink',
      token_hash: link.properties.hashed_token,
    });
  if (error || !verified.session) {
    console.error('데스크톱 세션 발급 실패', error?.message);
    return null;
  }
  const s = verified.session;
  return {
    accessToken: s.access_token,
    refreshToken: s.refresh_token,
    expiresAt: s.expires_at ?? 0,
  };
}

/** 데스크톱 토큰 갱신 (access token은 1시간) */
export async function refreshDesktopTokens(
  refreshToken: string,
): Promise<DesktopTokens | null> {
  if (!refreshToken) return null;
  const { data, error } = await createStatelessClient().auth.refreshSession({
    refresh_token: refreshToken,
  });
  if (error || !data.session) return null;
  const s = data.session;
  return {
    accessToken: s.access_token,
    refreshToken: s.refresh_token,
    expiresAt: s.expires_at ?? 0,
  };
}
