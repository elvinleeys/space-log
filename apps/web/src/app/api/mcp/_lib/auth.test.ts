import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/shared/api/supabase/server', () => ({
  createAdminClient: () => null,
}));

const { keyFromRequest, ownerOfKey } = await import('./auth');
const { hashAiKey } = await import('@/shared/api/aiKey');

const KEY = 'sl_7Qm2vR9cXk4TzB8nWp3L';

function fakeDb(row: { key_id: string; owner_id: string } | null) {
  const seen = { hash: '', used: false };
  const q: Record<string, unknown> = {};
  q.select = () => q;
  q.eq = (col: string, v: string) => {
    if (col === 'key_hash') seen.hash = v;
    return q;
  };
  q.maybeSingle = async () => ({ data: row, error: null });
  q.update = () => {
    seen.used = true;
    return q;
  };
  q.then = (ok: (v: { error: null }) => void) => ok({ error: null });
  return { db: { from: () => q } as never, seen };
}

const req = (headers: Record<string, string> = {}) =>
  new Request('https://web.test/api/mcp', { method: 'POST', headers });

describe('연결 키 꺼내기 (Claude 커넥터에 넣는 방식이 달라도)', () => {
  it.each([
    ['x-api-key 값에 키만', { 'x-api-key': KEY }],
    ['값에 한 줄을 통째로', { 'x-api-key': `x-api-key: ${KEY}` }],
    ['따옴표·앞뒤 공백', { 'x-api-key': ` "${KEY}" ` }],
    ['Authorization: Bearer', { authorization: `Bearer ${KEY}` }],
    ['Authorization 값에 키만', { authorization: KEY }],
    ['Bearer + 한 줄', { authorization: `Bearer x-api-key: ${KEY}` }],
  ])('%s', (_name, headers) => {
    expect(keyFromRequest(req(headers))).toEqual({ key: KEY });
  });

  it('아무 값도 없으면 missing, 키 모양이 아니면 invalid', () => {
    expect(keyFromRequest(req())).toEqual({ error: 'missing' });
    expect(keyFromRequest(req({ 'x-api-key': 'abc' }))).toEqual({
      error: 'invalid',
    });
    // 웹 로그인 토큰 같은 다른 Bearer 값은 키로 보지 않는다
    expect(
      keyFromRequest(req({ authorization: 'Bearer eyJhbGciOi.payload.sig' })),
    ).toEqual({ error: 'invalid' });
  });
});

describe('MCP 연결 키 확인', () => {
  it('맞는 키: 해시로 찾아 주인을 돌려주고 마지막 사용을 남긴다', async () => {
    const { db, seen } = fakeDb({ key_id: 'k1', owner_id: 'u1' });
    expect(await ownerOfKey(req({ 'x-api-key': KEY }), db)).toEqual({
      ownerId: 'u1',
    });
    expect(seen.hash).toBe(hashAiKey(KEY));
    expect(seen.used).toBe(true);
  });

  it('없는 헤더는 missing, 폐기한 키는 invalid (사용 기록 안 남김)', async () => {
    expect(await ownerOfKey(req(), fakeDb(null).db)).toEqual({
      error: 'missing',
    });
    const revoked = fakeDb(null);
    expect(await ownerOfKey(req({ 'x-api-key': KEY }), revoked.db)).toEqual({
      error: 'invalid',
    });
    expect(revoked.seen.used).toBe(false);
  });
});
