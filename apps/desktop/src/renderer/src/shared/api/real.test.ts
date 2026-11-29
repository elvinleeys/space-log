import { describe, expect, it, vi } from 'vitest';

const saveRecordIpc = vi.fn(async (..._args: unknown[]) => ({
  recordId: 'r1',
}));
const serverGroup = {
  group_id: 'g1',
  name: '읽을거리',
  color: 'sky',
  shape: 'basic',
  is_default: false,
};
const createGroupIpc = vi.fn<
  (name: string) => Promise<{ group: typeof serverGroup } | { error: string }>
>(async () => ({ group: serverGroup }));
vi.mock('@/shared/ipc', () => ({
  ipc: {
    saveRecord: saveRecordIpc,
    listGroups: async () => [
      serverGroup,
      { ...serverGroup, group_id: 'g0', color: 'gray', is_default: true },
    ],
    createGroup: createGroupIpc,
  },
}));

const { realApi } = await import('./real');
const { saveRecord } = realApi;

describe('실제 저장', () => {
  it('메모는 파일 없이 보내고, 고른 그룹을 함께 보낸다', async () => {
    expect(await saveRecord({ kind: 'memo', text: '메모' }, 'group-1')).toEqual(
      {
        recordId: 'r1',
      },
    );
    const [request, files] = saveRecordIpc.mock.calls.at(-1)!;
    expect(request).toMatchObject({
      record_type: 'memo',
      collected_from: 'desktop',
      information_content: '메모',
    });
    expect((request as { group_id?: string }).group_id).toBe('group-1');
    expect(files).toEqual([]);
  });

  it('그룹을 못 불러와 고른 그룹이 비었으면 group_id를 보내지 않는다', async () => {
    await saveRecord({ kind: 'memo', text: '메모' }, '');
    const [request] = saveRecordIpc.mock.calls.at(-1)!;
    expect((request as { group_id?: string }).group_id).toBeUndefined();
  });

  it('파일 기록은 넣은 순서대로 내용을 넘긴다', async () => {
    const entry = (name: string, text: string) => ({
      name,
      size: text.length,
      blob: new Blob([text]),
    });
    await saveRecord(
      { kind: 'file', files: [entry('a.txt', 'A'), entry('b.txt', 'BB')] },
      'group-1',
    );
    const [request, files] = saveRecordIpc.mock.calls.at(-1)!;
    expect((request as { files: unknown[] }).files).toEqual([
      { name: 'a.txt', size: 1 },
      { name: 'b.txt', size: 2 },
    ]);
    expect(
      (files as Uint8Array[]).map((f) => new TextDecoder().decode(f)),
    ).toEqual(['A', 'BB']);
  });

  it('내용을 읽을 수 없는 파일이 있으면 보내지 않는다', async () => {
    saveRecordIpc.mockClear();
    await expect(
      saveRecord({ kind: 'file', files: [{ name: 'a.txt', size: 1 }] }, 'g'),
    ).rejects.toThrow();
    expect(saveRecordIpc).not.toHaveBeenCalled();
  });
});

describe('실제 그룹', () => {
  it('서버 그룹을 화면 그룹으로 바꾼다 (색 이름 → 색상 코드)', async () => {
    expect(await realApi.listGroups()).toEqual([
      { id: 'g1', name: '읽을거리', color: '#7fe3ff', isDefault: false },
      { id: 'g0', name: '읽을거리', color: '#cfd6e6', isDefault: true },
    ]);
  });

  it('그룹 만들기가 실패하면 서버 메시지로 던진다', async () => {
    expect((await realApi.createGroup('읽을거리')).id).toBe('g1');
    createGroupIpc.mockResolvedValueOnce({
      error: '같은 이름의 그룹이 이미 있어요',
    });
    await expect(realApi.createGroup('읽을거리')).rejects.toThrow(
      '같은 이름의 그룹이 이미 있어요',
    );
  });
});
