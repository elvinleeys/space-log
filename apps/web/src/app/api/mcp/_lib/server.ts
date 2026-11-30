import 'server-only';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { McpError, mcpStore } from './store';

type Store = ReturnType<typeof mcpStore>;

const ok = (value: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }],
});
const fail = (message: string) => ({
  content: [{ type: 'text' as const, text: message }],
  isError: true,
});

/** 도구 실행: 알려 줄 수 있는 실패는 그 문구로, 그 밖은 기록 내용 없이 오류 종류만 남긴다 */
const run =
  <A>(fn: (args: A) => Promise<unknown>) =>
  async (args: A) => {
    try {
      return ok(await fn(args));
    } catch (e) {
      if (e instanceof McpError) return fail(e.message);
      console.error('[mcp] 도구 실패:', e instanceof Error ? e.message : e);
      return fail(
        'Spacelog에서 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
      );
    }
  };

/**
 * Spacelog MCP 서버 (F10): 찾기·저장·수정·삭제. 요청마다 연결 키 주인의 store로 새로 만든다 (상태 없음)
 */
export function createSpacelogMcp(store: Store): McpServer {
  const server = new McpServer(
    { name: 'spacelog', version: '1.0.0' },
    {
      instructions:
        '사용자의 Spacelog 기록을 찾고 저장한다. 답할 때는 찾은 기록의 제목과 link를 함께 알려 준다. ' +
        '그룹 이름을 말하면 그 그룹에, 없거나 말하지 않으면 ‘분류 안 된 기록’에 저장된다. ' +
        "'챗봇이 읽지 않을 그룹'의 기록은 읽거나 저장할 수 없다. 지운 기록은 30일 동안 보관된다.",
    },
  );

  server.registerTool(
    'search_records',
    {
      title: '기록 찾기',
      description:
        '사용자의 Spacelog 기록을 뜻과 글자로 찾는다. 제목·그룹·넣은 날·요약·메모·link를 돌려준다.',
      inputSchema: {
        query: z.string().min(1).max(400).describe('찾을 내용'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(10)
          .optional()
          .describe('최대 개수 (기본 5)'),
      },
      annotations: { readOnlyHint: true },
    },
    run(({ query, limit }: { query: string; limit?: number }) =>
      store.search(query, limit),
    ),
  );

  server.registerTool(
    'get_record',
    {
      title: '기록 보기',
      description: 'record_id로 기록 하나의 본문·메모·AI 분석을 본다.',
      inputSchema: { record_id: z.string().uuid() },
      annotations: { readOnlyHint: true },
    },
    run(({ record_id }: { record_id: string }) => store.get(record_id)),
  );

  server.registerTool(
    'list_groups',
    {
      title: '그룹 목록',
      description:
        '사용자의 그룹 이름 목록. ai_off가 true인 그룹은 읽거나 저장할 수 없다.',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    run(() => store.listGroups()),
  );

  server.registerTool(
    'save_record',
    {
      title: '기록 저장',
      description:
        '글(text) 또는 주소(url) 하나를 Spacelog 기록으로 저장한다. group에 그룹 이름을 주면 그 그룹에, 없는 그룹이거나 비우면 ‘분류 안 된 기록’에 들어간다.',
      inputSchema: {
        text: z
          .string()
          .max(20000)
          .optional()
          .describe('저장할 글 (메모 기록)'),
        url: z
          .string()
          .max(2000)
          .optional()
          .describe('저장할 링크 (http·https)'),
        title: z.string().max(200).optional(),
        memo: z
          .string()
          .max(5000)
          .optional()
          .describe('이 기록을 남기는 이유·맥락'),
        group: z.string().max(40).optional().describe('그룹 이름'),
      },
    },
    run(
      (args: {
        text?: string;
        url?: string;
        title?: string;
        memo?: string;
        group?: string;
      }) => store.save(args),
    ),
  );

  server.registerTool(
    'update_record',
    {
      title: '기록 수정',
      description:
        '기록의 제목·메모·그룹(이름)을 바꾼다. 보내지 않은 칸은 그대로 둔다.',
      inputSchema: {
        record_id: z.string().uuid(),
        title: z.string().max(200).optional(),
        memo: z.string().max(5000).optional(),
        group: z
          .string()
          .max(40)
          .optional()
          .describe('옮길 그룹 이름 (있는 그룹만)'),
      },
      annotations: { idempotentHint: true },
    },
    run(
      ({
        record_id,
        ...rest
      }: {
        record_id: string;
        title?: string;
        memo?: string;
        group?: string;
      }) => store.update(record_id, rest),
    ),
  );

  server.registerTool(
    'delete_record',
    {
      title: '기록 삭제',
      description:
        '기록을 지운다. 바로 화면에서 사라지고 30일 동안 보관된 뒤 완전히 지워진다. 지우기 전에 사용자에게 확인한다.',
      inputSchema: { record_id: z.string().uuid() },
      annotations: { destructiveHint: true },
    },
    run(({ record_id }: { record_id: string }) => store.trash(record_id)),
  );

  return server;
}
