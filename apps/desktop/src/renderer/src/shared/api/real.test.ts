import { describe, expect, it, vi } from 'vitest';

const saveRecordIpc = vi.fn(async (..._args: unknown[]) => ({
  recordId: 'r1',
}));
vi.mock('@/shared/ipc', () => ({ ipc: { saveRecord: saveRecordIpc } }));

const { saveRecord } = await import('./real');

describe('실제 저장', () => {
  it('메모는 파일 없이 보내고, 고른 그룹은 보내지 않는다', async () => {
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
    expect((request as { group_id?: string }).group_id).toBeUndefined();
    expect(files).toEqual([]);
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
