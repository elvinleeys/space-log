import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/shared/api/supabase/server', () => ({
  createAdminClient: () => null,
}));
vi.mock('@/shared/api/ai/embed', () => ({ embedText: async () => [0.1] }));
const qdrant = { found: [] as string[], moved: [] as string[] };
vi.mock('@/shared/api/qdrant', () => ({
  searchRecords: async (_v: number[], userId: string) => {
    expect(userId).toBe('u1');
    return qdrant.found;
  },
  setRecordVectorsGroup: async (ids: string[]) => {
    qdrant.moved.push(...ids);
  },
}));
const processed: string[] = [];
vi.mock('@/shared/api/worker', () => ({
  requestProcessing: (id: string) => processed.push(id),
}));

const { mcpStore, McpError, OFF_GROUP } = await import('./store');

const G = {
  home: {
    group_id: 'g-home',
    name: '분류 안 된 기록',
    is_default: true,
    ai_search_excluded: false,
  },
  plan: {
    group_id: 'g-plan',
    name: '제품 기획',
    is_default: false,
    ai_search_excluded: false,
  },
  off: {
    group_id: 'g-off',
    name: '비밀',
    is_default: false,
    ai_search_excluded: true,
  },
};
const rec = (over: Record<string, unknown> = {}) => ({
  record_id: 'r1',
  record_type: 'memo',
  title: '온보딩 메모',
  source_url: null,
  information_content: '첫 화면',
  original_context: null,
  summary: null,
  summary_detail: null,
  status: 'done',
  created_at: '2026-11-30T01:00:00Z',
  group_id: 'g-plan',
  record_file: [],
  ...over,
});

const db = {
  record: rec() as Record<string, unknown> | null,
  calls: [] as { table: string; ops: [string, unknown[]][] }[],
  inserted: null as Record<string, unknown> | null,
  updated: null as Record<string, unknown> | null,
};

// supabase-js 흉내: 체인마다 부른 메서드를 남겨 owner_id 필터를 확인한다
function from(table: string) {
  const ops: [string, unknown[]][] = [];
  db.calls.push({ table, ops });
  const q: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'is', 'neq', 'in', 'or', 'order', 'limit'])
    q[m] = (...a: unknown[]) => {
      ops.push([m, a]);
      return q;
    };
  q.insert = (v: Record<string, unknown>) => {
    ops.push(['insert', [v]]);
    db.inserted = v;
    if (db.record) db.record = { ...db.record, ...v };
    return q;
  };
  q.update = (v: Record<string, unknown>) => {
    ops.push(['update', [v]]);
    db.updated = v;
    return q;
  };
  q.returns = async () =>
    table === 'record_group'
      ? { data: Object.values(G), error: null }
      : { data: db.record ? [db.record] : [], error: null };
  q.maybeSingle = async () => ({ data: db.record, error: null });
  q.then = (ok: (v: { error: null }) => void) => ok({ error: null });
  return q;
}

const store = () =>
  mcpStore('u1', 'https://web.test', { from } as unknown as Parameters<
    typeof mcpStore
  >[2]);

beforeEach(() => {
  db.record = rec();
  db.calls = [];
  db.inserted = null;
  db.updated = null;
  qdrant.found = [];
  qdrant.moved = [];
  processed.length = 0;
});

/** 모든 조회·변경이 owner_id = u1을 건다 */
const allScoped = () =>
  db.calls.every(({ ops }) =>
    ops.some(
      ([m, a]) =>
        (m === 'eq' && a[0] === 'owner_id' && a[1] === 'u1') ||
        (m === 'insert' && (a[0] as { owner_id: string }).owner_id === 'u1'),
    ),
  );

describe('MCP store', () => {
  it('찾기: 결과에 웹 주소, 모든 조회가 owner_id·trashed_at을 건다', async () => {
    qdrant.found = ['r1'];
    const out = await store().search('온보딩');
    expect(out[0]).toMatchObject({
      record_id: 'r1',
      title: '온보딩 메모',
      group: '제품 기획',
      link: 'https://web.test/?record=r1',
    });
    expect(allScoped()).toBe(true);
    const recordCalls = db.calls.filter(
      (c) => c.table === 'information_record',
    );
    expect(
      recordCalls.every(({ ops }) =>
        ops.some(([m, a]) => m === 'is' && a[0] === 'trashed_at'),
      ),
    ).toBe(true);
  });

  it('꺼진 그룹의 기록은 찾기에서 빠지고 보기·수정·삭제는 거절', async () => {
    db.record = rec({ group_id: 'g-off' });
    qdrant.found = ['r1'];
    expect(await store().search('온보딩')).toEqual([]);
    await expect(store().get('r1')).rejects.toThrow(OFF_GROUP);
    await expect(store().update('r1', { memo: 'x' })).rejects.toThrow(
      OFF_GROUP,
    );
    await expect(store().trash('r1')).rejects.toThrow(OFF_GROUP);
  });

  it('저장: 그룹 이름 → 그 그룹, 없는 이름·비움 → 분류 안 된 기록, 꺼진 그룹 거절', async () => {
    await store().save({ text: '회의 메모', group: '제품 기획' });
    expect(db.inserted).toMatchObject({
      owner_id: 'u1',
      group_id: 'g-plan',
      record_type: 'memo',
      collected_from: 'mcp',
      status: 'queued',
    });
    expect(processed).toHaveLength(1);
    await store().save({ text: '메모', group: '없는 그룹' });
    expect(db.inserted).toMatchObject({ group_id: 'g-home' });
    await expect(store().save({ text: '메모', group: '비밀' })).rejects.toThrow(
      OFF_GROUP,
    );
    await store().save({ url: 'https://youtu.be/abc' });
    expect(db.inserted).toMatchObject({
      record_type: 'video',
      source_url: 'https://youtu.be/abc',
    });
    await expect(store().save({})).rejects.toBeInstanceOf(McpError);
    expect(allScoped()).toBe(true);
  });

  it('수정: 제목·메모·그룹, 없는 그룹은 오류, 그룹이 바뀌면 벡터도', async () => {
    await store().update('r1', {
      title: '새 제목',
      memo: '메모',
      group: '분류 안 된 기록',
    });
    expect(db.updated).toMatchObject({
      title: '새 제목',
      original_context: '메모',
      group_id: 'g-home',
    });
    expect(qdrant.moved).toEqual(['r1']);
    await expect(store().update('r1', { group: '없는 그룹' })).rejects.toThrow(
      '그룹이 없어요',
    );
    await expect(store().update('r1', { group: '비밀' })).rejects.toThrow(
      OFF_GROUP,
    );
    await expect(store().update('r1', {})).rejects.toBeInstanceOf(McpError);
  });

  it('삭제: 휴지통으로 (trashed_at·지운 곳, 30일 보관)', async () => {
    await store().trash('r1');
    expect(Object.keys(db.updated ?? {})).toEqual(['trashed_at', 'trashed_by']);
    expect((db.updated as { trashed_by: string }).trashed_by).toBe('AI');
    expect(allScoped()).toBe(true);
  });

  it('없는 기록은 찾지 못했다고', async () => {
    db.record = null;
    await expect(store().get('r9')).rejects.toThrow('찾지 못했어요');
  });
});
