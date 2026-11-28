'use server';

import { redirect } from 'next/navigation';
import { requestOrigin } from '@/shared/api/requestOrigin';
import { createSessionClient } from '@/shared/api/supabase/server';
import { safeNextPath } from '@/shared/lib/authRules';

/** Google 로그인 시작: Google 창으로 보내고, 끝나면 /auth/callback에서 세션을 만든다 */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const next = safeNextPath(String(formData.get('next') ?? '')) ?? '/';
  const callback = new URL('/auth/callback', await requestOrigin());
  callback.searchParams.set('next', next);

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: callback.toString() },
  });
  if (error || !data.url) {
    console.error('Google 로그인 시작 실패', error?.code, error?.message);
    redirect('/login?reason=failed');
  }
  redirect(data.url);
}
