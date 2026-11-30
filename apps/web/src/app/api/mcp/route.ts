// /api/mcp — Spacelog MCP 서버 (AI 연결, F10). Claude(웹·데스크톱·Claude Code)가 연결 키(x-api-key)로 붙는다.
// 상태 없는 Streamable HTTP: 요청마다 키를 확인하고 그 사용자의 서버를 새로 만든다
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { ownerOfKey } from './_lib/auth';
import { createSpacelogMcp } from './_lib/server';
import { mcpStore } from './_lib/store';

/** 찾기(임베딩·Qdrant)·저장이 끝날 때까지 */
export const maxDuration = 60;

const unauthorized = () =>
  Response.json(
    {
      jsonrpc: '2.0',
      error: {
        code: -32001,
        message:
          '연결 키가 없거나 폐기됐어요. Spacelog 계정 설정에서 키를 새로 만들어 넣어 주세요.',
      },
      id: null,
    },
    { status: 401 },
  );

async function handle(request: Request): Promise<Response> {
  const ownerId = await ownerOfKey(request);
  if (!ownerId) return unauthorized();
  const origin = new URL(request.url).origin;
  const server = createSpacelogMcp(mcpStore(ownerId, origin));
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
