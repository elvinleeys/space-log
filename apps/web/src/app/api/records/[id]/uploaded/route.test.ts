import { beforeEach, describe, expect, it, vi } from 'vitest';

const RECORD_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = 'u1';

const state = {
  record: null as { record_id: string; status: string } | null,
  files: [] as { file_path: string }[],
  stored: [] as { name: string }[],
};
const updates: unknown[] = [];
const requestProcessing = vi.fn();

// supabase-js 체이닝 흉내: 테이블마다 마지막 호출에서 결과를 돌려준다
function table(name: string) {
  const q = {
    select: () => q,
    eq: () => q,
    update: (v: unknown) => (updates.push(v), q),
    maybeSingle: async () => ({
      data:
        updates.length && state.record
          ? { ...state.record, status: 'queued' }
          : state.record,
      error: null,
    }),
    returns: async () => ({
      data: name === 'record_file' ? state.files : null,
      error: null,
    }),
  };
  return q;
}

vi.mock('@/shared/api/supabase/server', () => ({
  RECORDS_BUCKET: 'records',
  getAuthedClient: async () => ({
    supabase: { from: table },
    user: { id: USER_ID },
  }),
  createAdminClient: () => ({
    storage: {
      from: () => ({ list: async () => ({ data: state.stored, error: null }) }),
    },
  }),
}));
vi.mock('@/shared/api/worker', () => ({ requestProcessing }));

const { POST } = await import('./route');
const call = (id = RECORD_ID) =>
  POST(new Request('https://web.test', { method: 'POST' }), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  updates.length = 0;
  requestProcessing.mockClear();
  state.record = { record_id: RECORD_ID, status: 'uploading' };
  state.files = [
    { file_path: `${USER_ID}/${RECORD_ID}/a.txt` },
    { file_path: `${USER_ID}/${RECORD_ID}/b.png` },
  ];
  state.stored = [{ name: 'a.txt' }, { name: 'b.png' }];
});

describe('POST /api/records/{id}/uploaded', () => {
  it('파일이 모두 올라가면 queued로 바꾸고 가공을 요청한다', async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect((await res.json()).record.status).toBe('queued');
    expect(updates).toEqual([{ status: 'queued' }]);
    expect(requestProcessing).toHaveBeenCalledWith(RECORD_ID);
  });

  it('빠진 파일이 있으면 409 UPLOAD_INCOMPLETE이고 상태를 바꾸지 않는다', async () => {
    state.stored = [{ name: 'a.txt' }];
    const res = await call();
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe('UPLOAD_INCOMPLETE');
    expect(updates).toEqual([]);
    expect(requestProcessing).not.toHaveBeenCalled();
  });

  it('이미 queued 이후면 다시 요청하지 않고 그대로 돌려준다', async () => {
    state.record = { record_id: RECORD_ID, status: 'processing' };
    const res = await call();
    expect(res.status).toBe(200);
    expect(updates).toEqual([]);
    expect(requestProcessing).not.toHaveBeenCalled();
  });

  it('없는 기록이나 잘못된 id는 404', async () => {
    state.record = null;
    expect((await call()).status).toBe(404);
    expect((await call('not-a-uuid')).status).toBe(404);
  });
});
