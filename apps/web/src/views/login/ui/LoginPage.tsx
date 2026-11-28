import { Roboto } from 'next/font/google';
import { redirect } from 'next/navigation';
import { createSessionClient } from '@/shared/api/supabase/server';
import { safeNextPath } from '@/shared/lib/authRules';
import { LoginScreen, type LoginReason } from './LoginScreen';

// Google 로그인 버튼 글꼴 (Google 규정 Roboto 500). 로그인 화면에서만 불러온다 → globals.css --font-google
const roboto = Roboto({
  weight: '500',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-roboto',
});

type SearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

function toReason(params: SearchParams): LoginReason {
  if (first(params.from) === 'logout') return 'logout';
  const r = first(params.reason);
  return r === 'expired' || r === 'failed' || r === 'link-expired' ? r : null;
}

export async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const next = safeNextPath(first(params.next)) ?? '/';

  // 이미 로그인했으면 가려던 곳으로
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect(next);

  return (
    <div className={roboto.variable}>
      <LoginScreen next={next} reason={toReason(params)} />
    </div>
  );
}
