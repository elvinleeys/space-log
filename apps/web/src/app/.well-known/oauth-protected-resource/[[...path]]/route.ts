// 보호 자원 정보 (RFC 9728, MCP 인증). Claude가 /api/mcp의 401을 받으면 여기를 읽어
// 토큰을 발급하는 곳(Supabase Auth OAuth 2.1 서버)을 알아낸다. 경로 뒤 /api/mcp가 붙어 와도 같은 답
import { protectedResource } from '@/app/api/mcp/_lib/auth';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': '*',
};

export function GET(request: Request): Response {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl)
    return Response.json({ error: 'server_error' }, { status: 500 });
  return Response.json(
    protectedResource(new URL(request.url).origin, supabaseUrl),
    { headers: CORS },
  );
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: CORS });
}
