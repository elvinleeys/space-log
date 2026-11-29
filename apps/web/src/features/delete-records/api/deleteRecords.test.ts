import { beforeEach, describe, expect, it, vi } from 'vitest';

const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';

// 부른 순서를 남겨 삭제 절차 순서를 확인한다
const calls: string[] = [];
let storageError: unknown = null;
let rows = [
  { record_id: ID1, record_file: [{ file_path: 'u/r1/a.pdf' }] },
  { record_id: ID2, record_file: [] },
];

function table() {
  let op = 'select';
  const q = {
    select: () => q,
    update: (v: { status: string }) => ((op = `update:${v.status}`), q),
    delete: () => ((op = 'delete'), q),
    in: () => {
      calls.push(op);
      return op === 'select' ? q : Promise.resolve({ error: null });
    },
    returns: async () => ({ data: rows, error: null }),
  };
  return q;
}

let qdrantError: unknown = null;
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/shared/api/qdrant', () => ({
  deleteRecordVectors: async (ids: string[]) => {
    calls.push(`qdrant:${ids.join(',')}`);
    if (qdrantError) throw qdrantError;
  },
}));
vi.mock('@/shared/api/supabase/server', () => ({
  RECORDS_BUCKET: 'records',
  createSessionClient: async () => ({ from: table }),
  createAdminClient: () => ({
    storage: {
      from: () => ({
        remove: async (paths: string[]) => {
          calls.push(`storage:${paths.join(',')}`);
          return { error: storageError };
        },
      }),
    },
  }),
}));

const { deleteRecords } = await import('./deleteRecords');

beforeEach(() => {
  calls.length = 0;
  storageError = null;
  qdrantError = null;
  rows = [
    { record_id: ID1, record_file: [{ file_path: 'u/r1/a.pdf' }] },
    { record_id: ID2, record_file: [] },
  ];
});

describe('기록 지우기', () => {
  it('deleting 표시 → Qdrant 벡터 → Storage 파일 → DB 순서로 지운다', async () => {
    expect(await deleteRecords([ID1, ID2])).toEqual({ ok: true, deleted: 2 });
    expect(calls).toEqual([
      'select',
      'update:deleting',
      `qdrant:${ID1},${ID2}`,
      'storage:u/r1/a.pdf',
      'delete',
    ]);
  });

  it('Qdrant 삭제가 실패하면 Storage·DB를 지우지 않고 deleting으로 남긴다', async () => {
    qdrantError = new Error('qdrant down');
    const res = await deleteRecords([ID1, ID2]);
    expect(res.ok).toBe(false);
    expect(calls).toEqual([
      'select',
      'update:deleting',
      `qdrant:${ID1},${ID2}`,
    ]);
  });

  it('Storage 삭제가 실패하면 DB를 지우지 않고 deleting으로 남긴다', async () => {
    storageError = new Error('storage down');
    const res = await deleteRecords([ID1]);
    expect(res.ok).toBe(false);
    expect(calls).not.toContain('delete');
  });

  it('잘못된 입력은 아무것도 하지 않는다', async () => {
    for (const bad of [[], ['x'], 'id', [ID1, 1], Array(201).fill(ID1)])
      expect((await deleteRecords(bad)).ok).toBe(false);
    expect(calls).toEqual([]);
  });

  it('남의 기록이라 조회되지 않으면(RLS) 지우지 않는다', async () => {
    rows = [];
    expect(await deleteRecords([ID1])).toEqual({ ok: true, deleted: 0 });
    expect(calls).toEqual(['select']);
  });
});
