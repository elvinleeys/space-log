// Next 16 proxy (이전 이름 middleware). 매 요청 Supabase 세션 쿠키를 갱신하고,
// 로그인하지 않은 사용자가 화면 경로에 오면 로그인 페이지로 보낸다. API는 각 라우트가 직접 확인한다.
import { NextResponse, type NextRequest } from 'next/server';
import { createProxyClient } from '@/shared/api/supabase/server';

const PUBLIC_PATHS = [
  /^\/login(\/|$)/,
  /^\/reset-password(\/|$)/,
  /^\/auth\//,
  /^\/landing(\/|$)/,
];

export async function proxy(request: NextRequest) {
  const applyCookies: Array<(response: NextResponse) => void> = [];
  const supabase = createProxyClient(request, (apply) =>
    applyCookies.push(apply),
  );
  const { data } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  let response: NextResponse;
  if (!data.user && !PUBLIC_PATHS.some((re) => re.test(pathname))) {
    const url = request.nextUrl.clone();
    // 세션 쿠키는 있는데 사용자를 못 찾으면 오래 써서 만료된 것 (A4 안내)
    const expired = request.cookies
      .getAll()
      .some((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name));
    if (pathname === '/' && !expired && !search) {
      // 처음 온 사람(로그인한 적 없음)에게는 첫 주소에서 랜딩을 보여 준다. 주소는 '/' 그대로 둔다
      url.pathname = '/landing';
      response = NextResponse.rewrite(url);
    } else {
      url.pathname = '/login';
      url.search = '';
      if (expired) url.searchParams.set('reason', 'expired');
      if (pathname !== '/') url.searchParams.set('next', pathname + search);
      response = NextResponse.redirect(url);
    }
  } else {
    // 갱신된 쿠키가 반영된 요청으로 다음 단계에 넘긴다
    response = NextResponse.next({ request });
  }
  applyCookies.forEach((apply) => apply(response));
  return response;
}

export const config = {
  matcher: [
    // .well-known/: MCP OAuth 보호 자원 정보는 로그인 없이 읽혀야 한다
    '/((?!api/|\\.well-known/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico|woff2?|css|js)$).*)',
  ],
};
