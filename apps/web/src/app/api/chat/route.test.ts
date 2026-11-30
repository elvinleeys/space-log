import { splitNdjson, type ChatStreamEvent } from '@space-log/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const CONV = '11111111-1111-4111-8111-111111111111';
const REC = '22222222-2222-4222-8222-222222222222';
const row = {
  record_id: REC,
  record_type: 'memo',
  title: '온보딩 메모',
  source_url: null,
  information_content: '첫 화면 개선',
  original_context: null,
  status: 'done',
  created_at: '2026-11-30T01:00:00Z',
  summary_detail: null,
  record_file: [],
  record_group: {
    name: '제품 기획',
    color: 'blue',
    is_default: false,
    ai_search_excluded: false,
  },
};

const state = {
  authed: true,
  off: [] as { group_id: string; name: string }[],
  found: [REC] as string[],
  records: [row] as (typeof row)[],
  inserts: [] as { table: string; v: Record<string, unknown> }[],
  aiCalls: 0,
  /** 같은 대화의 앞 메시지 (최근 것부터, DB 조회 순서) */
  history: [] as { role: string; content: string; sources: string[] }[],
  embedded: '',
  prompt: '',
};

// supabase-js 체이닝 흉내: 테이블마다 끝 메서드가 돌려줄 값을 고른다
function from(table: string) {
  let inserting: Record<string, unknown> | null = null;
  const q: Record<string, unknown> = {};
  const self = () => q;
  for (const m of [
    'select',
    'eq',
    'neq',
    'in',
    'order',
    'limit',
    'gte',
    'lt',
    'update',
  ])
    q[m] = self;
  q.insert = (v: Record<string, unknown>) => {
    inserting = v;
    state.inserts.push({ table, v });
    return q;
  };
  q.single = async () =>
    table === 'chat_conversation'
      ? { data: { conversation_id: CONV }, error: null }
      : { data: { message_id: 'm1' }, error: null };
  q.returns = async () => {
    if (table === 'record_group') return { data: state.off, error: null };
    if (table === 'information_record')
      return { data: state.records, error: null };
    if (table === 'chat_message') return { data: state.history, error: null };
    return { data: [], error: null };
  };
  // insert(...)만 하고 기다리는 경우 (질문 저장)
  q.then = (ok: (v: { error: null }) => void) => ok({ error: null });
  void inserting;
  return q;
}

vi.mock('@/shared/api/supabase/server', () => ({
  getAuthedClient: async () =>
    state.authed ? { supabase: { from }, user: { id: 'u1' } } : null,
}));
vi.mock('@/shared/api/ai/embed', () => ({
  embedText: async (t: string) => {
    state.embedded = t;
    return [0.1, 0.2];
  },
}));
vi.mock('@/shared/api/qdrant', () => ({
  searchRecords: async (_v: number[], userId: string, excluded: string[]) => {
    expect(userId).toBe('u1');
    expect(excluded).toEqual(state.off.map((g) => g.group_id));
    return state.found;
  },
}));
vi.mock('@/shared/api/ai/stream', () => ({
  streamAnswer: async function* (_system: string, user: string) {
    state.aiCalls += 1;
    state.prompt = user;
    yield '‘온보딩 메모’';
    yield ' 기록이에요.';
  },
}));

const { POST } = await import('./route');

async function ask(question: unknown, conversation_id?: string) {
  const res = await POST(
    new Request('https://web.test/api/chat', {
      method: 'POST',
      body: JSON.stringify({ question, conversation_id }),
    }),
  );
  if (!res.ok) return { status: res.status, events: [] as ChatStreamEvent[] };
  return { status: res.status, events: splitNdjson(await res.text()).events };
}
const textOf = (events: ChatStreamEvent[]) =>
  events.flatMap((e) => (e.type === 'delta' ? [e.text] : [])).join('');

beforeEach(() => {
  state.authed = true;
  state.off = [];
  state.found = [REC];
  state.records = [row];
  state.inserts = [];
  state.aiCalls = 0;
  state.history = [];
  state.embedded = '';
  state.prompt = '';
});

describe('POST /api/chat', () => {
  it('기록 검색: meta(출처) → delta 여러 번 → done, 질문·답을 저장', async () => {
    const { status, events } = await ask('온보딩 첫 화면 이야기');
    expect(status).toBe(200);
    expect(events[0]).toMatchObject({
      type: 'meta',
      conversation_id: CONV,
      sources: [
        { record_id: REC, title: '온보딩 메모', group_name: '제품 기획' },
      ],
    });
    expect(textOf(events)).toBe('‘온보딩 메모’ 기록이에요.');
    expect(events.at(-1)).toEqual({
      type: 'done',
      message_id: 'm1',
      action: null,
    });
    const msgs = state.inserts.filter((i) => i.table === 'chat_message');
    expect(msgs.map((m) => m.v.role)).toEqual(['user', 'assistant']);
    expect(msgs[1].v).toMatchObject({
      content: '‘온보딩 메모’ 기록이에요.',
      sources: [REC],
    });
  });

  it('사용법 질문은 FAQ 답을 AI 없이 보낸다', async () => {
    const { events } = await ask('그룹은 어떻게 지우나요');
    expect(textOf(events)).toContain('그룹 삭제');
    expect(state.aiCalls).toBe(0);
  });

  it('찾는 질문에 맞는 기록이 없으면 꺼진 그룹 안내와 설정 바로가기', async () => {
    state.found = [];
    state.off = [{ group_id: 'g-off', name: '비밀' }];
    const { events } = await ask('회의록 어디 있었지?');
    expect(textOf(events)).toContain('찾는 기록을 찾지 못했어요.');
    expect(textOf(events)).toContain('지금 꺼져 있는 그룹: ‘비밀’');
    expect(events.at(-1)).toMatchObject({ type: 'done', action: 'settings' });
    expect(state.aiCalls).toBe(0);
  });

  it('꺼진 그룹·가공 전 기록은 재료에서 뺀다', async () => {
    state.records = [
      {
        ...row,
        record_group: { ...row.record_group, ai_search_excluded: true },
      },
    ];
    const { events } = await ask('온보딩 이야기');
    expect(textOf(events)).toContain('거기까지는 아직 떠다녀 보지 못했어요.');
    state.records = [{ ...row, status: 'processing' }];
    expect(textOf((await ask('온보딩 이야기')).events)).toContain('거기까지는');
  });

  it('기간 정리는 그 기간 기록으로 AI가 답한다', async () => {
    const { events } = await ask('이번 주 기록 정리해줘');
    expect(events[0]).toMatchObject({
      type: 'meta',
      sources: [{ record_id: REC }],
    });
    expect(state.aiCalls).toBe(1);
  });

  it('이어 묻기: 검색에 안 잡혀도 앞 답의 출처로 AI가 답하고, 직전 질문을 검색 글에 붙인다', async () => {
    state.found = [];
    state.history = [
      {
        role: 'assistant',
        content: '‘온보딩 메모’ 기록이에요.',
        sources: [REC],
      },
      { role: 'user', content: '온보딩 아이디어 뭐였지?', sources: [] },
    ];
    const { events } = await ask('이전 대화 내용 중 이것을 분석해줘', CONV);
    expect(state.embedded).toBe(
      '온보딩 아이디어 뭐였지?\n이전 대화 내용 중 이것을 분석해줘',
    );
    expect(events[0]).toMatchObject({
      type: 'meta',
      sources: [{ record_id: REC }],
    });
    expect(state.aiCalls).toBe(1);
    expect(state.prompt).toContain(
      '이전 대화:\n사용자: 온보딩 아이디어 뭐였지?',
    );
    expect(state.prompt).toContain('아래 기록과 이전 대화만 근거로');
  });

  it('새 대화는 질문만으로 찾고, 앞 출처가 없으면 그대로 못 찾음', async () => {
    state.found = [];
    const { events } = await ask('이전 대화 내용 중 이것을 분석해줘');
    expect(state.embedded).toBe('이전 대화 내용 중 이것을 분석해줘');
    expect(textOf(events)).toContain('거기까지는');
    expect(state.aiCalls).toBe(0);
  });

  it('빈 질문·너무 긴 질문 400, 로그인하지 않았으면 401', async () => {
    expect((await ask('  ')).status).toBe(400);
    expect((await ask('가'.repeat(401))).status).toBe(400);
    state.authed = false;
    expect((await ask('안녕')).status).toBe(401);
  });
});
