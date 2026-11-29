import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// after()에 넘긴 작업을 모아 두었다가 테스트에서 직접 끝까지 실행한다
const tasks: (() => Promise<void>)[] = [];
vi.mock('server-only', () => ({}));
vi.mock('next/server', () => ({
  after: (task: () => Promise<void>) => tasks.push(task),
}));

const { requestProcessing, WORKER_TIMEOUT_MS } = await import('./worker');

const fetchMock = vi.fn();
const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

beforeEach(() => {
  tasks.length = 0;
  fetchMock.mockReset();
  warn.mockClear();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('WORKER_URL', 'https://worker.test');
  vi.stubEnv('WORKER_SECRET', 's3');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('가공 요청', () => {
  it('응답 뒤(after) 가공 서버를 부르고 끝까지 기다린다', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }));
    requestProcessing('r1');
    // 바로 부르지 않고 after 작업으로 남긴다
    expect(fetchMock).not.toHaveBeenCalled();
    expect(tasks).toHaveLength(1);
    await tasks[0]();

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('https://worker.test/process');
    expect(init.headers['X-Worker-Secret']).toBe('s3');
    expect(JSON.parse(init.body)).toEqual({ record_id: 'r1' });
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(WORKER_TIMEOUT_MS).toBe(60_000);
    expect(warn).not.toHaveBeenCalled();
  });

  it('거절되면(401 등) 상태 코드를 남긴다', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    requestProcessing('r1');
    await tasks[0]();
    expect(warn.mock.calls[0][0]).toContain('401');
    expect(warn.mock.calls[0][0]).not.toContain('s3');
  });

  it('네트워크 오류도 던지지 않고 남긴다', async () => {
    fetchMock.mockRejectedValue(new Error('timeout'));
    requestProcessing('r1');
    await expect(tasks[0]()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
  });

  it('주소나 비밀값이 없으면 보내지 않는다', () => {
    vi.stubEnv('WORKER_URL', '');
    requestProcessing('r1');
    expect(tasks).toHaveLength(0);
  });
});
