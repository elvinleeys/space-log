import { afterEach, describe, expect, it, vi } from 'vitest';

const accessToken = vi.fn<() => Promise<string | null>>();
const expireSession = vi.fn();
vi.mock('../auth/token-store', () => ({ accessToken, expireSession }));
const fetchTranscript = vi.fn<(url: string) => Promise<string | null>>();
vi.mock('./transcript', () => ({ fetchTranscript }));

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

  it('서버가 로그인을 거절하면(401) 로그아웃 처리한다', async () => {
    accessToken.mockResolvedValue('token');
    stub(
      { error: { code: 'UNAUTHORIZED', message: '로그인이 필요해요' } },
      401,
    );
    await expect(listGroups()).rejects.toThrow('로그인이 필요해요');
    expect(expireSession).toHaveBeenCalledTimes(1);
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

describe('영상 링크 자막 (main)', () => {
  const video = {
    record_type: 'video' as const,
    collected_from: 'desktop' as const,
    source_url: 'https://youtu.be/abc',
  };
  const stubCreate = () => {
    const fetchMock = vi.fn(async (_url: string | URL, _init: RequestInit) =>
      Response.json(
        { record: { record_id: 'r1' }, files: [], uploads: [] },
        { status: 201 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };

  it('받은 자막을 기록 생성 요청에 실어 보낸다', async () => {
    accessToken.mockResolvedValue('token');
    fetchTranscript.mockResolvedValue('자막 글');
    const fetchMock = stubCreate();
    await saveRecord(video, []);
    expect(fetchTranscript).toHaveBeenCalledWith('https://youtu.be/abc');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual({
      ...video,
      transcript: '자막 글',
    });
  });

  it('자막을 못 받아도 저장은 하고, 영상이 아니면 자막을 찾지 않는다', async () => {
    accessToken.mockResolvedValue('token');
    fetchTranscript.mockReset().mockResolvedValue(null);
    const fetchMock = stubCreate();
    expect(await saveRecord(video, [])).toEqual({ recordId: 'r1' });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual(
      video,
    );

    fetchTranscript.mockClear();
    stubCreate();
    await saveRecord(memo, []);
    expect(fetchTranscript).not.toHaveBeenCalled();
  });
});
