import { beforeEach, describe, expect, it, vi } from 'vitest';

const G1 = '11111111-1111-4111-8111-111111111111';
const G2 = '22222222-2222-4222-8222-222222222222';
const DEF = '33333333-3333-4333-8333-333333333333';
const R1 = '44444444-4444-4444-8444-444444444444';

const calls: string[] = [];
let records = [{ record_id: R1 }];
const groups = [
  { group_id: G1, name: '제품 기획', is_default: false },
  { group_id: G2, name: '읽은 것들', is_default: false },
  { group_id: DEF, name: '분류 안 된 기록', is_default: true },
];

function table(name: string) {
  let op = 'select';
  let deletingOnly = false;
  const q = {
    select: () => q,
    update: (v: Record<string, unknown>) => (
      (op = `update:${name}:${JSON.stringify(v)}`),
      q
    ),
    delete: () => ((op = `delete:${name}`), q),
    eq: (col: string, v: string) => {
      if (col === 'status' && v === 'deleting') deletingOnly = true;
      if (op !== 'select') {
        calls.push(op);
        return Promise.resolve({ error: null });
      }
      return q;
    },
    returns: async () =>
      name === 'record_group'
        ? { data: groups, error: null }
        : { data: deletingOnly ? [] : records, error: null },
  };
  return q;
}

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/shared/api/supabase/server', () => ({
  createSessionClient: async () => ({
    from: table,
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
  }),
  // 보관 중(trashed) 기록 옮기기: 남긴 호출만 확인
  createAdminClient: () => ({
    from: () => {
      const q = {
        update: () => q,
        eq: () => q,
        not: () => {
          calls.push('admin:move-trashed');
          return Promise.resolve({ error: null });
        },
      };
      return q;
    },
  }),
}));
vi.mock('@/shared/api/qdrant', () => ({
  setRecordVectorsGroup: async (ids: string[], g: string) =>
    calls.push(`qdrant:${ids.join(',')}>${g}`),
}));
vi.mock('@/shared/api/trash', () => ({
  trashRecords: async (_o: string, ids: string[], by: string) =>
    calls.push(`trash:${ids.join(',')}:${by}`),
  orphanTrash: async (_o: string, g: string, home: string) =>
    calls.push(`orphan:${g}>${home}`),
}));
vi.mock('@/shared/api/removeRecords', () => ({
  removeRecords: async (_s: unknown, ids: string[]) => {
    calls.push(`remove:${ids.join(',')}`);
    return { ok: true, deleted: ids.length };
  },
}));

const { updateGroup } = await import('./updateGroup');
const { removeGroup } = await import('./removeGroup');

beforeEach(() => {
  calls.length = 0;
  records = [{ record_id: R1 }];
});

describe('그룹 수정', () => {
  it('이름·색·모양을 저장한다', async () => {
    const res = await updateGroup(G1, {
      name: ' 새 이름 ',
      color: 'red',
      shape: 'ring',
    });
    expect(res).toEqual({ ok: true });
    expect(calls).toEqual([
      'update:record_group:{"color":"red","shape":"ring","name":"새 이름"}',
    ]);
  });

  it('같은 이름, 분류 안 된 기록 이름 바꾸기, 모르는 색은 막는다', async () => {
    expect(await updateGroup(G1, { name: '읽은 것들' })).toMatchObject({
      ok: false,
      message: '같은 이름의 그룹이 이미 있어요',
    });
    expect(await updateGroup(DEF, { name: '바꾼 이름' })).toMatchObject({
      ok: false,
    });
    expect(await updateGroup(G1, { color: 'cyan' })).toMatchObject({
      ok: false,
    });
  });

  it('분류 안 된 기록은 색·모양도 바꾸지 않는다', async () => {
    expect(await updateGroup(DEF, { shape: 'earth' })).toMatchObject({
      ok: false,
    });
    expect(await updateGroup(DEF, { color: 'red' })).toMatchObject({
      ok: false,
    });
    expect(calls).toEqual([]);
  });
});

describe('그룹 지우기·합치기', () => {
  it('합치기: 기록을 옮기고(Qdrant 포함) 그룹을 지운다', async () => {
    expect(await removeGroup(G1, { moveTo: G2 })).toEqual({ ok: true });
    expect(calls).toEqual([
      `update:information_record:{"group_id":"${G2}"}`,
      `qdrant:${R1}>${G2}`,
      'admin:move-trashed',
      'delete:record_group',
    ]);
  });

  it('기록까지 지우기: 기록은 휴지통으로, 휴지통 기록은 없어진 그룹 표시와 함께 분류 안 된 기록으로', async () => {
    expect(await removeGroup(G1, { withRecords: true })).toEqual({ ok: true });
    expect(calls).toEqual([
      `trash:${R1}:user`,
      `orphan:${G1}>${DEF}`,
      'delete:record_group',
    ]);
  });

  it('기록이 있는데 방법이 없거나, 분류 안 된 기록이면 지우지 않는다', async () => {
    expect((await removeGroup(G1)).ok).toBe(false);
    expect((await removeGroup(DEF, { withRecords: true })).ok).toBe(false);
    expect((await removeGroup(G1, { moveTo: G1 })).ok).toBe(false);
    expect(calls).toEqual([]);
  });

  it('빈 그룹은 바로 지운다', async () => {
    records = [];
    expect(await removeGroup(G2)).toEqual({ ok: true });
    expect(calls).toEqual([`orphan:${G2}>${DEF}`, 'delete:record_group']);
  });
});
