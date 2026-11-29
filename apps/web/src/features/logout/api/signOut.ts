'use server';

import { redirect } from 'next/navigation';
import { createSessionClient } from '@/shared/api/supabase/server';

/** 로그아웃 → 로그인 페이지 + '로그아웃했어요' 안내 */
export async function signOut(): Promise<void> {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect('/login?from=logout');
}
