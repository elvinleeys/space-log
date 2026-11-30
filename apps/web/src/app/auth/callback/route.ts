// OAuth(Google)·비밀번호 재설정 메일이 돌아오는 곳. code를 세션으로 바꾸고 next로 보낸다
import { NextResponse, type NextRequest } from 'next/server';
import { requestOrigin } from '@/shared/api/requestOrigin';
import { createSessionClient } from '@/shared/api/supabase/server';
import { safeNextPath } from '@/shared/lib/authRules';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  // nextUrl.origin은 개발 서버에서 localhost로 바뀔 수 있어, 사용자가 연 주소(Host 헤더) 기준으로 보낸다.
  // 다른 호스트로 보내면 방금 만든 세션 쿠키가 따라가지 않는다
  const origin = await requestOrigin();
  const code = searchParams.get('code');
  const next = safeNextPath(searchParams.get('next')) ?? '/';
  // Google 연동(link=google)은 이미 로그인한 상태라, 실패해도 로그인 페이지가 아니라 홈으로 돌려보낸다
  const failTo =
    searchParams.get('link') === 'google'
      ? // 고른 Google 계정으로 이미 가입한 Spacelog 계정이 따로 있으면 연결할 수 없다
        searchParams.get('error_code') === 'identity_already_exists'
        ? '/?google=exists'
        : '/?google=failed'
      : next === '/reset-password'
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
