import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = {
  authed: true,
  groups: [] as { name: string; is_default: boolean }[],
};
const inserted: Record<string, unknown>[] = [];

// supabase-js 체이닝 흉내: 조회는 returns, 만들기는 insert → single
const query = {
  select: () => query,
  order: () => query,
  returns: async () => ({ data: state.groups, error: null }),
  insert: (row: Record<string, unknown>) => (inserted.push(row), query),
  single: async () => ({
    data: { group_id: 'g-new', ...inserted.at(-1) },
    error: null,
  }),
};

vi.mock('@/shared/api/supabase/server', () => ({
  getAuthedClient: async () =>
    state.authed
      ? { supabase: { from: () => query }, user: { id: 'u1' } }
      : null,
}));

const { GET, POST } = await import('./route');
const call = (body: unknown) =>
  POST(
    new Request('https://web.test/api/groups', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  inserted.length = 0;
  state.authed = true;
  state.groups = [
    { name: '분류 안 된 기록', is_default: true },
    { name: '디자인 참고', is_default: false },
  ];
});

describe('POST /api/groups', () => {
  it('그룹을 만들고 201로 돌려준다. 색은 기본 그룹을 뺀 그룹 수로 정한다', async () => {
    const res = await call({ name: '  읽을거리 ' });
    expect(res.status).toBe(201);
    expect((await res.json()).group).toMatchObject({
      group_id: 'g-new',
      name: '읽을거리',
      color: 'orange',
      is_default: false,
    });
    expect(inserted).toEqual([
      { owner_id: 'u1', name: '읽을거리', color: 'orange', is_default: false },
    ]);
  });

  it('같은 이름이 있으면 409 GROUP_NAME_TAKEN이고 만들지 않는다', async () => {
    for (const name of ['디자인 참고', '분류 안 된 기록']) {
      const res = await call({ name });
      expect(res.status).toBe(409);
      expect((await res.json()).error.code).toBe('GROUP_NAME_TAKEN');
    }
    expect(inserted).toEqual([]);
  });

  it('이름이 없거나 JSON이 아니면 400 INVALID_INPUT', async () => {
    for (const body of [{}, { name: '   ' }, 'not json'])
      expect((await call(body)).status).toBe(400);
    expect(inserted).toEqual([]);
  });

  it('로그인하지 않았으면 401', async () => {
    state.authed = false;
    expect((await call({ name: '읽을거리' })).status).toBe(401);
  });
});

describe('GET /api/groups', () => {
  const get = () => GET(new Request('https://web.test/api/groups'));

  it("내 그룹을 돌려준다. '분류 안 된 기록'은 맨 아래", async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect((await res.json()).groups).toEqual([
      { name: '디자인 참고', is_default: false },
      { name: '분류 안 된 기록', is_default: true },
    ]);
  });

  it('로그인하지 않았으면 401', async () => {
    state.authed = false;
    expect((await get()).status).toBe(401);
  });
});
