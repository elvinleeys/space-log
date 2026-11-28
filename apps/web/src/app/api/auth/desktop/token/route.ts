// 데스크톱 앱: 일회용 코드 + PKCE 검증값 → 토큰 (fake-web.ts의 exchangeCode가 부를 API)
// 요청 { code, verifier } → 200 { accessToken, refreshToken, expiresAt } / 400 { error: { code: 'INVALID_CODE', message } }
import { NextResponse } from 'next/server';
import { exchangeDesktopCode } from '@/features/desktop-login';

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const code =
    typeof body === 'object' && body && 'code' in body ? body.code : null;
  const verifier =
    typeof body === 'object' && body && 'verifier' in body
      ? body.verifier
      : null;
  if (typeof code !== 'string' || typeof verifier !== 'string')
    return NextResponse.json(
      {
        error: { code: 'INVALID_INPUT', message: 'code와 verifier가 필요해요' },
      },
      { status: 400 },
    );

  const tokens = await exchangeDesktopCode(code, verifier);
  if (!tokens)
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_CODE',
          message: '코드가 맞지 않거나 만료됐어요. 다시 로그인해 주세요',
        },
      },
      { status: 400 },
    );
  return NextResponse.json(tokens, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
