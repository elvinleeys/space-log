import { beforeEach, describe, expect, it, vi } from 'vitest';

const ID = '11111111-1111-4111-8111-111111111111';
const BASE = {
  record_id: ID,
  record_type: 'url',
  status: 'done',
  original_context: '메모',
  summary: null as string | null,
  summary_detail: null as Record<string, unknown> | null,
  analysis_status: 'none',
  analyzed_context: null as string | null,
  analysis_moved_at: null as string | null,
  record_group: { ai_search_excluded: false },
};
const DONE = {
  ...BASE,
  summary: '한 줄',
  summary_detail: { one_line: '한 줄', key_points: ['가', '나', '다'] },
  analysis_status: 'done',
  analyzed_context: '메모',
};

const state = {
  authed: true,
  record: BASE as typeof BASE | null,
  /** analyzing으로 바꾸는 update가 행을 돌려주는지 (이미 분석 중이면 null) */
  started: true,
  updates: [] as Record<string, unknown>[],
  calls: [] as string[],
};

// supabase-js 체이닝 흉내. update 뒤 maybeSingle은 started, 그 밖의 maybeSingle은 record. update만 하고 기다리면(then) 성공
function from() {
  let updating = false;
  const q = {
    select: () => q,
    eq: () => q,
    neq: () => q,
    update: (v: Record<string, unknown>) => {
      updating = true;
      state.updates.push(v);
      return q;
    },
    maybeSingle: async () => ({
      data: updating
        ? state.started
          ? { record_id: ID }
          : null
        : state.record,
      error: null,
    }),
    then: (ok: (v: { error: null }) => void) => ok({ error: null }),
  };
  return q;
}

vi.mock('server-only', () => ({}));
vi.mock('@/shared/api/supabase/server', () => ({
  getAuthedClient: async () =>
    state.authed ? { supabase: { from }, user: { id: 'u1' } } : null,
}));
vi.mock('@/shared/api/worker', () => ({
  requestAnalysis: (id: string) => state.calls.push(`analyze:${id}`),
}));
vi.mock('@/shared/api/qdrant', () => ({
  deleteSummaryVectors: async (id: string) =>
    state.calls.push(`qdrant-summary:${id}`),
}));

const { POST, DELETE } = await import('./route');
const call = (fn: typeof POST, id = ID) =>
  fn(new Request(`https://web.test/api/records/${id}/analysis`), {
    params: Promise.resolve({ id }),
  });
const code = async (res: Response) => (await res.json()).error.code;

beforeEach(() => {
  state.authed = true;
  state.record = BASE;
  state.started = true;
  state.updates = [];
  state.calls = [];
});

describe('POST /api/records/{id}/analysis', () => {
  it('분석 중으로 바꾸고 가공 서버에 요청한다 (202)', async () => {
    const res = await call(POST);
    expect(res.status).toBe(202);
    expect(state.updates).toEqual([{ analysis_status: 'analyzing' }]);
    expect(state.calls).toEqual([`analyze:${ID}`]);
  });

  it('메모·하이라이트는 400, 꺼진 그룹은 403, 분석 중이면 409', async () => {
    state.record = { ...BASE, record_type: 'memo' };
    expect(await code(await call(POST))).toBe('ANALYSIS_NOT_SUPPORTED');
    state.record = { ...BASE, record_group: { ai_search_excluded: true } };
    const off = await call(POST);
    expect(off.status).toBe(403);
    expect(await code(off)).toBe('AI_DISABLED_GROUP');
    state.record = { ...BASE, analysis_status: 'analyzing' };
    expect(await code(await call(POST))).toBe('ANALYSIS_IN_PROGRESS');
    expect(state.calls).toEqual([]);
  });

  it('다시 분석은 메모에 새로 쓴 글자가 10자 이상일 때만', async () => {
    state.record = { ...DONE, original_context: '메모 가나다' };
    const res = await call(POST);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toEqual({
      code: 'ANALYSIS_UNCHANGED',
      message: '메모에 10자 이상 새로 쓰면 다시 분석할 수 있어요 (지금 3자)',
    });
    state.record = { ...DONE, original_context: '메모 가나다라마바사아자차' };
    expect((await call(POST)).status).toBe(202);
  });

  it('동시에 두 번 눌러 이미 분석 중이 되었으면 요청하지 않는다', async () => {
    state.started = false;
    expect(await code(await call(POST))).toBe('ANALYSIS_IN_PROGRESS');
    expect(state.calls).toEqual([]);
  });

  it('로그인하지 않았으면 401, 없는 기록은 404', async () => {
    expect((await call(POST, 'abc')).status).toBe(404);
    state.record = null;
    expect((await call(POST)).status).toBe(404);
    state.authed = false;
    expect((await call(POST)).status).toBe(401);
  });
});

describe('DELETE /api/records/{id}/analysis', () => {
  it('정리글을 비우고 analysis_status none, 요약본 벡터만 지운다', async () => {
    state.record = DONE;
    const res = await call(DELETE);
    expect(res.status).toBe(200);
    expect(state.updates[0]).toMatchObject({
      summary: null,
      summary_detail: null,
      analysis_status: 'none',
      analysis_moved_at: null,
    });
    expect(state.calls).toEqual([`qdrant-summary:${ID}`]);
  });

  it('분석 중에는 지우지 않는다', async () => {
    state.record = { ...DONE, analysis_status: 'analyzing' };
    expect(await code(await call(DELETE))).toBe('ANALYSIS_IN_PROGRESS');
    expect(state.updates).toEqual([]);
  });
});
