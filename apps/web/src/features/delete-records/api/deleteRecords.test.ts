import { beforeEach, describe, expect, it, vi } from 'vitest';

const ID1 = '11111111-1111-4111-8111-111111111111';
const calls: string[] = [];
let restored: { title: string | null; group: string; lost: boolean }[] = [];

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/shared/api/supabase/server', () => ({
  createSessionClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
  }),
}));
vi.mock('@/shared/api/trash', () => ({
  trashRecords: async (owner: string, ids: string[], by: string) => {
    calls.push(`trash:${owner}:${ids.length}:${by}`);
    return ids.length;
  },
  purgeTrash: async (owner: string, ids: string[]) => {
    calls.push(`purge:${owner}:${ids.length}`);
    return { ok: true, deleted: ids.length };
  },
  restoreRecords: async (owner: string) => {
    calls.push(`restore:${owner}`);
    return restored;
  },
}));

const { deleteRecords, purgeRecords, restoreTrash } =
  await import('./deleteRecords');

beforeEach(() => {
  calls.length = 0;
});

describe('기록 지우기 = 휴지통으로', () => {
  it('세션 사용자의 기록을 직접 지움으로 휴지통에 넣는다', async () => {
    expect(await deleteRecords([ID1])).toEqual({ ok: true, deleted: 1 });
    expect(calls).toEqual(['trash:u1:1:user']);
  });

  it('잘못된 입력은 아무것도 하지 않는다', async () => {
    for (const bad of [[], ['x'], 'id', [ID1, 1], Array(201).fill(ID1)]) {
      expect((await deleteRecords(bad)).ok).toBe(false);
      expect((await purgeRecords(bad)).ok).toBe(false);
      expect((await restoreTrash(bad)).ok).toBe(false);
    }
    expect(calls).toEqual([]);
  });

  it('완전 삭제는 휴지통 삭제 절차로', async () => {
    expect(await purgeRecords([ID1])).toEqual({ ok: true, deleted: 1 });
    expect(calls).toEqual(['purge:u1:1']);
  });
});

describe('되살리기 토스트', () => {
  it('원래 그룹 / 없어진 그룹 / 여러 개', async () => {
    restored = [{ title: '지난 분기 메모', group: '제품 기획', lost: false }];
    expect(await restoreTrash([ID1])).toMatchObject({
      message: "'지난 분기 메모'를 제품 기획으로 되살렸어요",
    });
    restored = [
      { title: 'MCP 인증 방식 정리 글', group: '분류 안 된 기록', lost: true },
    ];
    expect(await restoreTrash([ID1])).toMatchObject({
      message:
        "원래 그룹이 없어서 'MCP 인증 방식 정리 글'을 분류 안 된 기록으로 되살렸어요",
    });
    restored = [{ title: '논문', group: '읽은 것들', lost: false }];
    expect(await restoreTrash([ID1])).toMatchObject({
      message: "'논문'을 읽은 것들로 되살렸어요",
    });
    restored = [restored[0], restored[0]];
    expect(await restoreTrash([ID1])).toMatchObject({
      message: '2개를 되살렸어요',
    });
  });
});
