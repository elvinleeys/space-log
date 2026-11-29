import { beforeEach, describe, expect, it, vi } from 'vitest';

const ID1 = '11111111-1111-4111-8111-111111111111';
const G1 = '22222222-2222-4222-8222-222222222222';
const NEW = '33333333-3333-4333-8333-333333333333';

const calls: { op: string; value?: unknown }[] = [];
const groups = [
  { group_id: G1, name: '새 그룹 2', is_default: false },
  { group_id: 'def', name: '분류 안 된 기록', is_default: true },
];

function table(name: string) {
  const q = {
    select: () => q,
    insert: (v: unknown) => (calls.push({ op: `insert:${name}`, value: v }), q),
    update: (v: unknown) => (calls.push({ op: `update:${name}`, value: v }), q),
    in: () => q,
    neq: () => q,
    single: async () => ({
      data: { group_id: NEW, name: '새 그룹 3', is_default: false },
      error: null,
    }),
    returns: async () =>
      name === 'record_group'
        ? { data: groups, error: null }
        : { data: [{ record_id: ID1 }], error: null },
  };
  return q;
}

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/shared/api/supabase/server', () => ({
  createSessionClient: async () => ({
    from: table,
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
  }),
}));

let qdrantError: unknown = null;
vi.mock('@/shared/api/qdrant', () => ({
  setRecordVectorsGroup: async (ids: string[], groupId: string) => {
    calls.push({ op: 'qdrant:group', value: { ids, groupId } });
    if (qdrantError) throw qdrantError;
  },
}));

const { moveRecords } = await import('./moveRecords');

beforeEach(() => {
  calls.length = 0;
  qdrantError = null;
});

describe('그룹 이동', () => {
  it('있는 그룹으로 옮기고 그룹 이름을 돌려준다', async () => {
    expect(await moveRecords([ID1], G1)).toEqual({
      ok: true,
      moved: 1,
      groupName: '새 그룹 2',
    });
    expect(calls).toEqual([
      { op: 'update:information_record', value: { group_id: G1 } },
      { op: 'qdrant:group', value: { ids: [ID1], groupId: G1 } },
    ]);
  });

  it('Qdrant group_id 갱신이 실패하면 DB는 옮긴 채로 알린다', async () => {
    qdrantError = new Error('qdrant down');
    const res = await moveRecords([ID1], G1);
    expect(res.ok).toBe(false);
    expect(res).toMatchObject({
      message: expect.stringContaining('검색 색인'),
    });
    expect(calls[0]).toEqual({
      op: 'update:information_record',
      value: { group_id: G1 },
    });
  });

  it("'new'면 다음 번호 새 그룹을 만들고 그리로 옮긴다", async () => {
    const res = await moveRecords([ID1], 'new');
    expect(res).toMatchObject({ ok: true, groupName: '새 그룹 3' });
    expect(calls[0]).toMatchObject({
      op: 'insert:record_group',
      value: { owner_id: 'u1', name: '새 그룹 3', is_default: false },
    });
    expect(calls[1]).toEqual({
      op: 'update:information_record',
      value: { group_id: NEW },
    });
  });

  it('없는(남의) 그룹이나 잘못된 입력은 옮기지 않는다', async () => {
    const other = '44444444-4444-4444-8444-444444444444';
    expect((await moveRecords([ID1], other)).ok).toBe(false);
    for (const [ids, t] of [
      [[], G1],
      [['x'], G1],
      [[ID1], 'x'],
      [Array(201).fill(ID1), G1],
    ] as const)
      expect((await moveRecords(ids, t)).ok).toBe(false);
    expect(calls).toEqual([]);
  });
});
