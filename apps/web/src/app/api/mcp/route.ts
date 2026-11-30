// /api/mcp — Spacelog MCP 서버 (AI 연결, F10). Claude(웹·데스크톱·Claude Code)가 연결 키(x-api-key)로 붙는다.
// 상태 없는 Streamable HTTP: 요청마다 키를 확인하고 그 사용자의 서버를 새로 만든다
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { ownerOfKey } from './_lib/auth';
import { createSpacelogMcp } from './_lib/server';
import { mcpStore } from './_lib/store';

/** 찾기(임베딩·Qdrant)·저장이 끝날 때까지 */
export const maxDuration = 60;

/**
 * 키 문제 응답. 키가 없으면 401(표준), 키를 보냈는데 틀렸거나 폐기됐으면 403.
 * Claude 커넥터는 401을 받으면 OAuth 로그인 등록을 시도해 '로그인 서비스에 등록하지 못했습니다'로 끝나므로,
 * 키를 넣은 경우에는 403으로 키 문제임을 바로 알린다 (이슈 #261)
 */
const keyError = (kind: 'missing' | 'invalid') =>
  Response.json(
    {
      jsonrpc: '2.0',
      error: {
        code: -32001,
        message:
          kind === 'missing'
            ? '연결 키가 없어요. 요청 헤더 이름 x-api-key, 값에 Spacelog 연결 키(sl_…)를 넣어 주세요.'
            : '연결 키가 맞지 않거나 폐기됐어요. Spacelog 계정 설정에서 키를 새로 만들어 값에 키(sl_…)만 넣어 주세요.',
      },
      id: null,
    },
    { status: kind === 'missing' ? 401 : 403 },
  );

async function handle(request: Request): Promise<Response> {
  const owner = await ownerOfKey(request);
  if ('error' in owner) return keyError(owner.error);
  const { ownerId } = owner;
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
