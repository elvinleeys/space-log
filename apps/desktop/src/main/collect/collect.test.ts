import { afterEach, describe, expect, it, vi } from 'vitest';

const accessToken = vi.fn<() => Promise<string | null>>();
vi.mock('../auth/token-store', () => ({ accessToken }));

const { createGroup, getRecordStatus, listGroups, saveRecord } =
  await import('.');
const { WEB_URL } = await import('../auth/web');

const memo = {
  record_type: 'memo' as const,
  collected_from: 'desktop' as const,
  information_content: '메모',
};

afterEach(() => vi.unstubAllGlobals());

describe('saveRecord (main)', () => {
  it('토큰을 실어 웹 서버에 기록을 만든다', async () => {
    accessToken.mockResolvedValue('token');
    const fetchMock = vi.fn(async (_url: string | URL, _init: RequestInit) =>
      Response.json(
        { record: { record_id: 'r1' }, files: [], uploads: [] },
        { status: 201 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    expect(await saveRecord(memo, [])).toEqual({ recordId: 'r1' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(`${WEB_URL}/api/records`);
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer token');
    expect(JSON.parse(init.body as string)).toEqual(memo);
  });

  it('로그인하지 않았으면 서버를 부르지 않고 실패한다', async () => {
    accessToken.mockResolvedValue(null);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(saveRecord(memo, [])).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('그룹·기록 상태 (main)', () => {
  const stub = (body: unknown, status = 200) => {
    const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) =>
      Response.json(body, { status }),
    );
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };

  it('토큰을 실어 그룹 목록과 기록 상태를 묻는다', async () => {
    accessToken.mockResolvedValue('token');
    let fetchMock = stub({ groups: [{ group_id: 'g1' }] });
    expect(await listGroups()).toEqual([{ group_id: 'g1' }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(`${WEB_URL}/api/groups`);
    expect(new Headers(init?.headers).get('Authorization')).toBe(
      'Bearer token',
    );

    fetchMock = stub({ record: { status: 'done' } });
    expect(await getRecordStatus('r1')).toBe('done');
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      `${WEB_URL}/api/records/r1`,
    );
  });

  it('그룹을 만들고, 실패하면 서버 메시지를 error로 돌려준다', async () => {
    accessToken.mockResolvedValue('token');
    const fetchMock = stub({ group: { group_id: 'g2' } }, 201);
    expect(await createGroup('읽을거리')).toEqual({
      group: { group_id: 'g2' },
    });
    const init = fetchMock.mock.calls[0][1];
    expect(init?.method).toBe('POST');
    expect(JSON.parse(init?.body as string)).toEqual({ name: '읽을거리' });

    stub(
      {
        error: {
          code: 'GROUP_NAME_TAKEN',
          message: '같은 이름의 그룹이 이미 있어요',
        },
      },
      409,
    );
    expect(await createGroup('읽을거리')).toEqual({
      error: '같은 이름의 그룹이 이미 있어요',
    });
  });

  it('로그인하지 않았으면 서버를 부르지 않는다', async () => {
    accessToken.mockResolvedValue(null);
    const fetchMock = stub({});
    await expect(listGroups()).rejects.toThrow('로그인이 필요해요');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
