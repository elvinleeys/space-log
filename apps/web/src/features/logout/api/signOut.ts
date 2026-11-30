'use server';

import { redirect } from 'next/navigation';
import { createSessionClient } from '@/shared/api/supabase/server';

/** 로그아웃 → 로그인 페이지 + '로그아웃했어요' 안내 */
export async function signOut(): Promise<void> {
  const supabase = await createSessionClient();
  // 이 브라우저의 로그인만 끊는다. 기본값(global)은 수집앱 등 다른 기기의 로그인까지 끊는다
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/login?from=logout');
}
