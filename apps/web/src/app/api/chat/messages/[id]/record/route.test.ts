import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const MSG = '33333333-3333-4333-8333-333333333333';
const REC = '44444444-4444-4444-8444-444444444444';

const state = {
  authed: true,
  answer: null as Record<string, unknown> | null,
  inserted: null as Record<string, unknown> | null,
  updated: null as Record<string, unknown> | null,
  updateError: null as unknown,
  removed: [] as string[][],
};

// supabase-js 체이닝 흉내
function from(table: string) {
  const q: Record<string, unknown> = {};
  let mode: 'select' | 'insert' | 'update' = 'select';
  for (const m of ['select', 'eq', 'lte', 'order', 'limit']) q[m] = () => q;
  q.insert = (v: Record<string, unknown>) => {
    mode = 'insert';
    state.inserted = v;
    return q;
  };
  q.update = (v: Record<string, unknown>) => {
    mode = 'update';
    state.updated = v;
    return q;
  };
  q.maybeSingle = async () => {
    if (table === 'record_group')
      return { data: { group_id: 'g-default' }, error: null };
    // 요청마다 chat_message 첫 조회는 답 메시지, 그다음은 질문
    if (table === 'chat_message' && msgReads++ === 0)
      return { data: state.answer, error: null };
    return {
      data: { content: '온보딩 첫 화면 개선 아이디어가 뭐였지?' },
      error: null,
    };
  };
  q.single = async () =>
    mode === 'insert'
      ? { data: { record_id: REC }, error: null }
      : { data: null, error: null };
  q.then = (ok: (v: { error: unknown }) => void) =>
    ok({ error: mode === 'update' ? state.updateError : null });
  return q;
}

let msgReads = 0;
vi.mock('@/shared/api/supabase/server', () => ({
  getAuthedClient: async () =>
    state.authed
      ? {
          supabase: { from },
          user: { id: 'u1' },
        }
      : null,
}));
vi.mock('@/shared/api/removeRecords', () => ({
  removeRecords: async (_s: unknown, ids: string[]) => {
    state.removed.push(ids);
    return { ok: true, deleted: ids.length };
  },
}));

const { POST, DELETE } = await import('./route');
const call = (fn: typeof POST, id = MSG) => {
  msgReads = 0;
  return fn(new Request('https://web.test/x', { method: 'POST' }), {
    params: Promise.resolve({ id }),
  });
};

const answer = (over: Record<string, unknown> = {}) => ({
  message_id: MSG,
  conversation_id: 'c1',
  role: 'assistant',
  content:
    '‘온보딩 메모’ 기록이에요.\n· 버튼 키우기\n· 목록 먼저\n· 이탈 줄이기',
  sources: ['r1'],
  saved_record_id: null,
  created_at: '2026-11-30T01:00:00Z',
  ...over,
});

beforeEach(() => {
  msgReads = 0;
  state.authed = true;
  state.answer = answer();
  state.inserted = null;
  state.updated = null;
  state.updateError = null;
  state.removed = [];
});

describe('POST /api/chat/messages/{id}/record', () => {
  it('답을 분류 안 된 기록에 chat 기록으로 만들고 메시지에 표시한다', async () => {
    const res = await call(POST);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ record_id: REC });
    expect(state.inserted).toMatchObject({
      owner_id: 'u1',
      group_id: 'g-default',
      record_type: 'chat',
      title: '우주먼지 답변 · 온보딩 첫 화면 개선 아이디어가 뭐였',
      status: 'done',
      analysis_status: 'done',
      summary: '‘온보딩 메모’ 기록이에요.',
      summary_detail: {
        one_line: '‘온보딩 메모’ 기록이에요.',
        key_points: ['버튼 키우기', '목록 먼저', '이탈 줄이기'],
        sources: ['r1'],
      },
    });
    expect(state.updated).toEqual({ saved_record_id: REC });
  });

  it('이미 저장했으면 409, 질문 메시지·없는 메시지는 404, 로그인 안 했으면 401', async () => {
    state.answer = answer({ saved_record_id: REC });
    expect((await call(POST)).status).toBe(409);
    state.answer = answer({ role: 'user' });
    expect((await call(POST)).status).toBe(404);
    expect((await call(POST, 'not-a-uuid')).status).toBe(404);
    state.authed = false;
    expect((await call(POST)).status).toBe(401);
  });

  it('표시를 못 남기면 만든 기록을 되돌린다', async () => {
    state.updateError = { message: 'boom' };
    expect((await call(POST)).status).toBe(500);
    expect(state.removed).toEqual([[REC]]);
  });
});

describe('DELETE /api/chat/messages/{id}/record', () => {
  it('저장한 기록을 삭제 절차로 지운다', async () => {
    state.answer = answer({ saved_record_id: REC });
    expect((await call(DELETE)).status).toBe(204);
    expect(state.removed).toEqual([[REC]]);
  });

  it('저장하지 않은 답이면 아무것도 지우지 않는다', async () => {
    expect((await call(DELETE)).status).toBe(204);
    expect(state.removed).toEqual([]);
  });
});
