import 'server-only';
import { createSessionClient } from '@/shared/api/supabase/server';

/** 목록 창에 보일 이름: 닉네임(app_user.display_name), 없으면 이메일 앞부분 */
export async function getUserName(): Promise<string> {
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from('app_user')
    .select('display_name, email')
    .maybeSingle<{ display_name: string | null; email: string | null }>();
  return data?.display_name?.trim() || data?.email?.split('@')[0] || '';
}
