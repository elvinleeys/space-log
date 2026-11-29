import { afterEach, describe, expect, it, vi } from 'vitest';

const accessToken = vi.fn<() => Promise<string | null>>();
vi.mock('../auth/token-store', () => ({ accessToken }));

const { saveRecord } = await import('.');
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
