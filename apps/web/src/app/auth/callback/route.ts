// OAuth(Google)·비밀번호 재설정 메일이 돌아오는 곳. code를 세션으로 바꾸고 next로 보낸다
import { NextResponse, type NextRequest } from 'next/server';
import { createSessionClient } from '@/shared/api/supabase/server';
import { safeNextPath } from '@/shared/lib/authRules';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const next = safeNextPath(searchParams.get('next')) ?? '/';
  const failTo =
    next === '/reset-password'
      ? '/login?reason=link-expired'
      : '/login?reason=failed';

  if (!code) return NextResponse.redirect(new URL(failTo, origin));
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error('세션 교환 실패', error.code, error.message);
    return NextResponse.redirect(new URL(failTo, origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
