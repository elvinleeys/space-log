import { beforeEach, describe, expect, it, vi } from 'vitest';

const ID = '11111111-1111-4111-8111-111111111111';
const RECORD = {
  record_id: ID,
  status: 'done',
  error_message: null,
  suggested_group_id: 'g1',
};
const state = {
  authed: true,
  record: RECORD as Record<string, unknown> | null,
  updated: null as Record<string, unknown> | null,
  patch: null as Record<string, unknown> | null,
};

// supabase-js 체이닝 흉내: select → eq → maybeSingle, update → eq → neq → select → maybeSingle
let mode: 'get' | 'patch' = 'get';
const query = {
  select: () => query,
  eq: () => query,
  neq: () => query,
  update: (v: Record<string, unknown>) => {
    mode = 'patch';
    state.patch = v;
    return query;
  },
  maybeSingle: async () => {
    const m = mode;
    mode = 'get';
    return { data: m === 'patch' ? state.updated : state.record, error: null };
  },
};

vi.mock('@/shared/api/supabase/server', () => ({
  getAuthedClient: async () =>
    state.authed
      ? { supabase: { from: () => query }, user: { id: 'u1' } }
      : null,
}));

const { GET, PATCH } = await import('./route');
const call = (id: string) =>
  GET(new Request(`https://web.test/api/records/${id}`), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  state.authed = true;
  state.record = RECORD;
  state.patch = null;
  state.updated = { record_id: ID, original_context: '메모', source_url: null };
});

describe('GET /api/records/{id}', () => {
  it('처리 상태와 추천 그룹을 돌려준다', async () => {
    const res = await call(ID);
    expect(res.status).toBe(200);
    expect((await res.json()).record).toEqual(RECORD);
  });

  it('식별값이 UUID가 아니거나 기록이 없으면 404 RECORD_NOT_FOUND', async () => {
    expect((await call('abc')).status).toBe(404);
    state.record = null;
    const res = await call(ID);
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe('RECORD_NOT_FOUND');
  });

  it('로그인하지 않았으면 401', async () => {
    state.authed = false;
    expect((await call(ID)).status).toBe(401);
  });
});

const patch = (id: string, body: unknown) =>
  PATCH(
    new Request(`https://web.test/api/records/${id}`, {
      method: 'PATCH',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );

describe('PATCH /api/records/{id}', () => {
  it('메모·링크를 저장하고 저장된 값을 돌려준다', async () => {
    const res = await patch(ID, {
      original_context: '메모',
      source_url: ' https://a.test ',
    });
    expect(res.status).toBe(200);
    expect(state.patch).toEqual({
      original_context: '메모',
      source_url: 'https://a.test',
    });
    expect((await res.json()).record.original_context).toBe('메모');
  });

  it('잘못된 본문은 400, 없는 기록은 404, 로그인하지 않았으면 401', async () => {
    expect((await patch(ID, 'not json')).status).toBe(400);
    expect((await patch(ID, { source_url: 'ftp://x' })).status).toBe(400);
    expect((await patch('abc', { original_context: 'x' })).status).toBe(404);
    state.updated = null;
    expect((await patch(ID, { original_context: 'x' })).status).toBe(404);
    state.authed = false;
    expect((await patch(ID, { original_context: 'x' })).status).toBe(401);
  });
});

describe('PATCH 메모에 옮기기 (move_analysis)', () => {
  const analyzed = {
    record_type: 'url',
    status: 'done',
    original_context: '내 메모',
    summary: '한 줄',
    summary_detail: { one_line: '한 줄', key_points: ['가', '나', '다'] },
    analysis_status: 'done',
    analyzed_context: '내 메모',
    analysis_moved_at: null,
  };

  it('요약 3개를 메모 끝에 덧붙이고 옮긴 시각을 남긴다', async () => {
    state.record = analyzed;
    const res = await patch(ID, { move_analysis: true });
    expect(res.status).toBe(200);
    expect(state.patch?.original_context).toBe('내 메모\n\n· 가\n· 나\n· 다');
    expect(typeof state.patch?.analysis_moved_at).toBe('string');
    expect(state.patch).not.toHaveProperty('move_analysis');
  });

  it('이미 옮겼으면 409 ANALYSIS_ALREADY_MOVED', async () => {
    state.record = { ...analyzed, analysis_moved_at: '2026-11-30T00:00:00Z' };
    const res = await patch(ID, { move_analysis: true });
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe('ANALYSIS_ALREADY_MOVED');
    expect(state.patch).toBeNull();
  });
});
