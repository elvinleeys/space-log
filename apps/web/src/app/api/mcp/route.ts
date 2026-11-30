// /api/mcp — Spacelog MCP 서버 (AI 연결, F10). Claude(웹·데스크톱·Claude Code)가 OAuth 토큰으로 붙는다.
// 상태 없는 Streamable HTTP: 요청마다 토큰을 확인하고 그 사용자의 서버를 새로 만든다
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { aiNameOf, ownerOfToken, resourceMetadataUrl } from './_lib/auth';
import { createSpacelogMcp } from './_lib/server';
import { mcpStore } from './_lib/store';

/** 찾기(임베딩·Qdrant)·저장이 끝날 때까지 */
export const maxDuration = 60;

/**
 * 토큰이 없거나 만료·폐기됐으면 401 + WWW-Authenticate. Claude는 이 헤더의 보호 자원 정보를 읽어
 * Supabase OAuth 로그인(동의 화면 /oauth/consent)을 시작하거나 토큰을 갱신한다
 */
const unauthorized = (origin: string) =>
  Response.json(
    {
      jsonrpc: '2.0',
      error: {
        code: -32001,
        message: 'Spacelog 로그인이 필요해요. 연결을 다시 진행해 주세요.',
      },
      id: null,
    },
    {
      status: 401,
      headers: {
        'WWW-Authenticate': `Bearer resource_metadata="${resourceMetadataUrl(origin)}"`,
      },
    },
  );

async function handle(request: Request): Promise<Response> {
  const origin = new URL(request.url).origin;
  const ownerId = await ownerOfToken(request);
  if (!ownerId) return unauthorized(origin);
  const server = createSpacelogMcp(
    mcpStore(ownerId, origin, undefined, () => aiNameOf(request)),
  );
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    void server.close();
  }
}

export const POST = handle;
export const GET = handle;
export const DELETE = handle;
