import { beforeEach, describe, expect, it, vi } from 'vitest';

const inserted: unknown[] = [];
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/shared/api/supabase/server', () => ({
  createSessionClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    from: () => {
      const q = {
        select: () => q,
        insert: (v: unknown) => (inserted.push(v), q),
        returns: async () => ({
          data: [{ name: '분류 안 된 기록' }, { name: '제품 기획' }],
          error: null,
        }),
        single: async () => ({ data: { group_id: 'g-new' }, error: null }),
      };
      return q;
    },
  }),
}));

const { createGroup } = await import('./createGroup');

beforeEach(() => {
  inserted.length = 0;
});

describe('새 그룹 만들기', () => {
  it('이름·색·모양으로 만든다', async () => {
    const res = await createGroup({
      name: ' 읽을거리 ',
      color: 'red',
      shape: 'ring',
    });
    expect(res).toEqual({ ok: true, groupId: 'g-new', name: '읽을거리' });
    expect(inserted).toEqual([
      {
        owner_id: 'u1',
        name: '읽을거리',
        color: 'red',
        shape: 'ring',
        is_default: false,
      },
    ]);
  });

  it('빈 이름·같은 이름·모르는 색이나 모양은 막는다', async () => {
    expect(
      (await createGroup({ name: ' ', color: 'blue', shape: 'basic' })).ok,
    ).toBe(false);
    expect(
      await createGroup({ name: '제품 기획', color: 'blue', shape: 'basic' }),
    ).toEqual({
      ok: false,
      message: '같은 이름의 그룹이 이미 있어요',
    });
    expect(
      (await createGroup({ name: 'A', color: 'gray', shape: 'basic' })).ok,
    ).toBe(false);
    expect(
      (await createGroup({ name: 'A', color: 'blue', shape: 'star' })).ok,
    ).toBe(false);
    expect(inserted).toEqual([]);
  });
});
