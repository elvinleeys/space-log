import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  createAdminClient,
  createStatelessClient,
} from '@/shared/api/supabase/server';

/**
 * MCP 요청의 사용자 확인 (OAuth). Claude 등은 Supabase OAuth 서버에서 받은 토큰을
 * `Authorization: Bearer <토큰>`으로 보낸다. 토큰이 없거나 만료·폐기됐으면 null → 401로 다시 로그인하게 한다
 */
export async function ownerOfToken(
  request: Request,
  db: Pick<SupabaseClient, 'auth'> = createStatelessClient(),
): Promise<string | null> {
  const token = request.headers
    .get('authorization')
    ?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}

/** 보호 자원 정보 주소 (RFC 9728). 401 응답의 WWW-Authenticate가 가리킨다 */
export const resourceMetadataUrl = (origin: string) =>
  `${origin}/.well-known/oauth-protected-resource/api/mcp`;

/** 보호 자원 정보: 이 MCP 서버의 토큰은 Supabase Auth(OAuth 2.1 서버)가 발급한다 */
export function protectedResource(origin: string, supabaseUrl: string) {
  return {
    resource: `${origin}/api/mcp`,
    authorization_servers: [`${supabaseUrl.replace(/\/$/, '')}/auth/v1`],
    bearer_methods_supported: ['header'],
    resource_name: 'Spacelog',
  };
}

/**
 * 토큰을 받은 AI 앱 이름 (휴지통 '지운 곳'). 토큰은 ownerOfToken에서 이미 확인했으므로 client_id 클레임만 읽고,
 * 이름은 Supabase OAuth 클라이언트 등록 정보에서 찾는다. 모르면 'AI'
 */
export async function aiNameOf(
  request: Request,
  admin: Pick<SupabaseClient, 'auth'> = createAdminClient(),
): Promise<string> {
  try {
    const token = request.headers
      .get('authorization')
      ?.match(/^Bearer\s+(\S+)$/i)?.[1];
    const payload = token?.split('.')[1];
    if (!payload) return 'AI';
    const clientId = (
      JSON.parse(Buffer.from(payload, 'base64url').toString()) as {
        client_id?: unknown;
      }
    ).client_id;
    if (typeof clientId !== 'string') return 'AI';
    const { data } = await admin.auth.admin.oauth.getClient(clientId);
    const name = data?.client_name?.trim();
    return name ? name.slice(0, 60) : 'AI';
  } catch {
    return 'AI';
  }
}
