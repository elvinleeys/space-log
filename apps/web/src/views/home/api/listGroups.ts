import 'server-only';
import type { GroupSummary } from '@/entities/group';
import { createSessionClient } from '@/shared/api/supabase/server';
import { searchFilter } from '../lib/searchFilter';

/**
 * 로그인한 사용자의 그룹과 기간 안 기록 수(검색 중이면 일치하는 수). 만든 순서, '분류 안 된 기록'은 맨 아래.
 * RLS로 본인 그룹·기록만 읽는다. 지우는 중(deleting)인 기록은 세지 않는다
 */
export async function listGroups(
  time: { start: string; end: string } | null,
  query: string,
): Promise<GroupSummary[]> {
  const supabase = await createSessionClient();
  let records = supabase
    .from('information_record')
    .select('group_id, created_at')
    .neq('status', 'deleting');
  if (time)
    records = records.gte('created_at', time.start).lt('created_at', time.end);
  const filter = searchFilter(query);
  if (filter) records = records.or(filter);

  // shortcut: 기록 수를 행을 받아 세므로 기록이 수만 개가 되면 느려진다, 그때 DB 함수(group by)로 바꾼다
  const filtered = Boolean(time || filter);
  const [groups, counted, all] = await Promise.all([
    supabase
      .from('record_group')
      .select('group_id, name, color, shape, is_default, ai_search_excluded')
      .order('created_at'),
    records.returns<{ group_id: string; created_at: string }[]>(),
    // 기간·검색이 없으면 위 결과가 곧 전체라 다시 읽지 않는다
    filtered
      ? supabase
          .from('information_record')
          .select('group_id')
          .neq('status', 'deleting')
          .returns<{ group_id: string }[]>()
      : null,
  ]);
  if (groups.error) throw groups.error;
  if (counted.error) throw counted.error;
  if (all?.error) throw all.error;

  const totals = new Map<string, number>();
  for (const r of (all ? all.data : counted.data) ?? [])
    totals.set(r.group_id, (totals.get(r.group_id) ?? 0) + 1);
  const counts = new Map<string, number>();
  const lastAt = new Map<string, string>();
  for (const r of counted.data ?? []) {
    counts.set(r.group_id, (counts.get(r.group_id) ?? 0) + 1);
    if (r.created_at > (lastAt.get(r.group_id) ?? ''))
      lastAt.set(r.group_id, r.created_at);
  }

  return (groups.data ?? [])
    .map((g) => ({
      ...g,
      count: counts.get(g.group_id) ?? 0,
      total: totals.get(g.group_id) ?? 0,
      last_at: lastAt.get(g.group_id) ?? null,
    }))
    .sort((a, b) => Number(a.is_default) - Number(b.is_default));
}
