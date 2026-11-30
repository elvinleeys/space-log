'use server';

import { redirect } from 'next/navigation';
import { requestOrigin } from '@/shared/api/requestOrigin';
import { createSessionClient } from '@/shared/api/supabase/server';

/**
 * Google 연동 시작: 지금 로그인한 계정에 Google 계정을 연결한다 (Supabase 계정 연결).
 * Google 창으로 보내고, 끝나면 /auth/callback이 /?google=linked 또는 /?google=failed로 돌려보낸다
 */
export async function linkGoogle(): Promise<void> {
  const callback = new URL('/auth/callback', await requestOrigin());
  callback.searchParams.set('next', '/?google=linked');
  callback.searchParams.set('link', 'google');

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.linkIdentity({
    provider: 'google',
    options: {
      redirectTo: callback.toString(),
      // 브라우저에 Google 계정이 하나만 로그인돼 있어도 어느 계정을 연결할지 고르게 한다
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error || !data.url) {
    console.error('Google 연동 시작 실패', error?.code, error?.message);
    redirect('/?google=failed');
  }
  redirect(data.url);
}
