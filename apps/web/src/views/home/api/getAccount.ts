import 'server-only';
import { googleLinkState, type GoogleLinkState } from '@/features/link-google';
import { createSessionClient } from '@/shared/api/supabase/server';

export interface Account {
  /** 목록 창에 보일 이름: 닉네임(app_user.display_name), 없으면 이메일 앞부분 */
  name: string;
  email: string;
  google: GoogleLinkState;
}

/** 목록 창의 이름과 계정 영역(이메일, Google 연동 상태)에 쓸 정보 */
export async function getAccount(): Promise<Account> {
  const supabase = await createSessionClient();
  const [{ data }, { data: auth }] = await Promise.all([
    supabase
      .from('app_user')
      .select('display_name, email')
      .maybeSingle<{ display_name: string | null; email: string | null }>(),
    supabase.auth.getUser(),
  ]);
  const email = data?.email ?? auth.user?.email ?? '';
  return {
    name: data?.display_name?.trim() || email.split('@')[0] || '',
    email,
    google: googleLinkState(auth.user),
  };
}
