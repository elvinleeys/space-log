// 데스크톱 앱: refresh token → 새 토큰 (access token은 1시간)
// 요청 { refreshToken } → 200 { accessToken, refreshToken, expiresAt } / 401 { error: { code: 'UNAUTHORIZED', message } }
import { NextResponse } from 'next/server';
import { refreshDesktopTokens } from '@/features/desktop-login';

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const refreshToken =
    typeof body === 'object' && body && 'refreshToken' in body
      ? body.refreshToken
      : null;
  if (typeof refreshToken !== 'string')
    return NextResponse.json(
      { error: { code: 'INVALID_INPUT', message: 'refreshToken이 필요해요' } },
      { status: 400 },
    );

  const tokens = await refreshDesktopTokens(refreshToken);
  if (!tokens)
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message: '다시 로그인해 주세요' } },
      { status: 401 },
    );
  return NextResponse.json(tokens, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
