'use server';

import { revalidatePath } from 'next/cache';
import { createSessionClient } from '@/shared/api/supabase/server';

/** Google 연동 해제. 이메일 로그인은 그대로 남는다 */
export async function unlinkGoogle(): Promise<{ ok: boolean }> {
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUserIdentities();
  const google = data?.identities.find((i) => i.provider === 'google');
  if (!google) return { ok: false };
  const { error } = await supabase.auth.unlinkIdentity(google);
  if (error) {
    console.error('Google 연동 해제 실패', error.code, error.message);
    return { ok: false };
  }
  revalidatePath('/');
  return { ok: true };
}
