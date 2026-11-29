import { beforeEach, describe, expect, it, vi } from 'vitest';

const ID = '11111111-1111-4111-8111-111111111111';
const RECORD = {
  record_id: ID,
  status: 'done',
  error_message: null,
  suggested_group_id: 'g1',
};
const state = { authed: true, record: RECORD as typeof RECORD | null };

// supabase-js 체이닝 흉내: select → eq → maybeSingle
const query = {
  select: () => query,
  eq: () => query,
  maybeSingle: async () => ({ data: state.record, error: null }),
};

vi.mock('@/shared/api/supabase/server', () => ({
  getAuthedClient: async () =>
    state.authed
      ? { supabase: { from: () => query }, user: { id: 'u1' } }
      : null,
}));

const { GET } = await import('./route');
const call = (id: string) =>
  GET(new Request(`https://web.test/api/records/${id}`), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  state.authed = true;
  state.record = RECORD;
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
