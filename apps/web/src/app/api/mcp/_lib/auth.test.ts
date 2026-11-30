import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/shared/api/supabase/server', () => ({
  createAdminClient: () => null,
}));

const { ownerOfKey } = await import('./auth');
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

const req = (key?: string) =>
  new Request('https://web.test/api/mcp', {
    method: 'POST',
    headers: key ? { 'x-api-key': key } : {},
  });

describe('MCP 연결 키 확인', () => {
  it('맞는 키: 해시로 찾아 주인을 돌려주고 마지막 사용을 남긴다', async () => {
    const { db, seen } = fakeDb({ key_id: 'k1', owner_id: 'u1' });
    expect(await ownerOfKey(req(KEY), db)).toBe('u1');
    expect(seen.hash).toBe(hashAiKey(KEY));
    expect(seen.used).toBe(true);
  });

  it('없는 헤더·모양이 다른 값·폐기한 키는 null', async () => {
    expect(await ownerOfKey(req(), fakeDb(null).db)).toBeNull();
    expect(await ownerOfKey(req('Bearer abc'), fakeDb(null).db)).toBeNull();
    const revoked = fakeDb(null);
    expect(await ownerOfKey(req(KEY), revoked.db)).toBeNull();
    expect(revoked.seen.used).toBe(false);
  });
});
