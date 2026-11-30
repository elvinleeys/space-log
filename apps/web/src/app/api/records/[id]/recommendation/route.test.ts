import { beforeEach, describe, expect, it, vi } from 'vitest';

const ID = '11111111-1111-4111-8111-111111111111';
const BASE = {
  record_id: ID,
  status: 'done',
  suggested_group_id: null as string | null,
  record_group: { is_default: true, ai_search_excluded: false },
};
const state = {
  authed: true,
  record: BASE as typeof BASE | null,
  calls: [] as string[],
  workerAnswer: 'g-worker' as string | null,
};

const query = {
  select: () => query,
  eq: () => query,
  neq: () => query,
  maybeSingle: async () => ({ data: state.record, error: null }),
};

vi.mock('@/shared/api/supabase/server', () => ({
  getAuthedClient: async () =>
    state.authed
      ? { supabase: { from: () => query }, user: { id: 'u1' } }
      : null,
}));
vi.mock('@/shared/api/worker', () => ({
  recommendGroup: async (id: string) => {
    state.calls.push(`recommend:${id}`);
    return state.workerAnswer;
  },
}));

const { POST } = await import('./route');
const call = (id = ID) =>
  POST(new Request(`https://web.test/api/records/${id}/recommendation`), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  state.authed = true;
  state.record = BASE;
  state.calls = [];
  state.workerAnswer = 'g-worker';
});

describe('POST /api/records/{id}/recommendation', () => {
  it('가공 서버가 고른 그룹을 돌려준다', async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ group_id: 'g-worker' });
    expect(state.calls).toEqual([`recommend:${ID}`]);
  });

  it('가공 뒤 남긴 추천이 있으면 AI를 부르지 않는다', async () => {
    state.record = { ...BASE, suggested_group_id: 'g-saved' };
    expect(await (await call()).json()).toEqual({ group_id: 'g-saved' });
    expect(state.calls).toEqual([]);
  });

  it('고르지 못하면 group_id null', async () => {
    state.workerAnswer = null;
    expect(await (await call()).json()).toEqual({ group_id: null });
  });

  it("'분류 안 된 기록'이 아니면 409, 꺼진 그룹 403, 가공 전 409", async () => {
    state.record = {
      ...BASE,
      record_group: { is_default: false, ai_search_excluded: false },
    };
    let res = await call();
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe('NOT_IN_DEFAULT_GROUP');
    state.record = {
      ...BASE,
      record_group: { is_default: true, ai_search_excluded: true },
    };
    res = await call();
    expect(res.status).toBe(403);
    state.record = { ...BASE, status: 'processing' };
    res = await call();
    expect((await res.json()).error.code).toBe('RECORD_NOT_READY');
    expect(state.calls).toEqual([]);
  });

  it('로그인하지 않았으면 401, 없는 기록은 404', async () => {
    expect((await call('abc')).status).toBe(404);
    state.record = null;
    expect((await call()).status).toBe(404);
    state.authed = false;
    expect((await call()).status).toBe(401);
  });
});
