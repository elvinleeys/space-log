// 데스크톱 로그인 마지막 단계: 로그인한 사용자에게 일회용 코드를 발급해 데스크톱 임시 서버(127.0.0.1)로 보낸다.
// 로그인 화면이 next로 이 경로를 넘기므로 이메일·Google 어느 쪽으로 로그인해도 여기로 온다
import { NextResponse, type NextRequest } from 'next/server';
import { issueDesktopCode } from '@/features/desktop-login';
import { requestOrigin } from '@/shared/api/requestOrigin';
import { createSessionClient } from '@/shared/api/supabase/server';
import {
  desktopCallbackUrl,
  parseDesktopParams,
} from '@/shared/lib/desktopLogin';

export async function GET(request: NextRequest) {
  const origin = await requestOrigin();
  const { searchParams, pathname, search } = request.nextUrl;
  const params = parseDesktopParams({
    port: searchParams.get('port'),
    challenge: searchParams.get('challenge'),
    state: searchParams.get('state'),
  });
  if (!params)
    return NextResponse.redirect(new URL('/login?reason=failed', origin));

  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    const login = new URL('/login', origin);
    login.searchParams.set('next', pathname + search);
    return NextResponse.redirect(login);
  }

  try {
    const code = await issueDesktopCode(data.user.id, params.challenge);
    return NextResponse.redirect(desktopCallbackUrl(params, code));
  } catch (e) {
    console.error(e);
    return NextResponse.redirect(new URL('/login?reason=failed', origin));
  }
}
