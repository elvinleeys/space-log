'use server';

import { requestOrigin } from '@/shared/api/requestOrigin';
import { createSessionClient } from '@/shared/api/supabase/server';
import { isEmail } from '@/shared/lib/authRules';

export type SendResetResult =
  { ok: true } | { ok: false; reason: 'invalid-email' | 'failed' };

/** 비밀번호 재설정 메일 보내기. 링크는 /auth/callback에서 세션으로 바뀐 뒤 /reset-password로 간다 (10분 유효, supabase/config.jsonc) */
export async function sendResetEmail(email: string): Promise<SendResetResult> {
  const trimmed = email.trim();
  if (!isEmail(trimmed)) return { ok: false, reason: 'invalid-email' };

  const callback = new URL('/auth/callback', await requestOrigin());
  callback.searchParams.set('next', '/reset-password');
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
    redirectTo: callback.toString(),
  });
  // 가입하지 않은 이메일인지는 알려 주지 않는다 (계정 존재 여부 노출 방지) — Supabase도 같은 응답을 준다
  if (error) {
    console.error('재설정 메일 실패', error.code, error.message);
    return { ok: false, reason: 'failed' };
  }
  return { ok: true };
}
