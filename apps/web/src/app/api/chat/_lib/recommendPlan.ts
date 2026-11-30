import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { describeRecord } from '@/entities/record';
import { AI_OFF_MESSAGE } from '@/shared/api/startAnalysis';
import { recommendGroup } from '@/shared/api/worker';
import { fixed, type ChatGroup, type Plan } from './plan';

/** 한 번에 추천하는 분류 안 된 기록 수 (2026-11-30 결정) */
export const RECOMMEND_LIMIT = 10;
/** 가공 서버 추천을 동시에 몇 개까지 */
const CONCURRENCY = 2;
/** 'n개 더 있어요'를 세는 상한 */
const COUNT_CAP = 100;

interface UnsortedRow {
  record_id: string;
  record_type: Parameters<typeof describeRecord>[0]['record_type'];
  title: string | null;
  source_url: string | null;
  information_content: string | null;
  status: string;
  suggested_group_id: string | null;
  record_file: Parameters<typeof describeRecord>[0]['files'];
}

/** 추천 한 줄 (자동으로 옮기지 않는다, 수락은 빠른 분류 카드) */
export function recommendLine(
  title: string,
  ready: boolean,
  groupName: string | null,
): string {
  if (!ready) return `· ‘${title}’ → 정리 중이라 다음에 추천할게요`;
  return groupName
    ? `· ‘${title}’ → ${groupName}`
    : `· ‘${title}’ → 어울리는 그룹을 찾지 못했어요`;
}

/**
 * '분류 안 된 기록 정리해줘' (AI 그룹 추천, F3 · 명세 08): 분류 안 된 기록 최근 10개마다 어울리는 기존 그룹을 골라
 * '기록 → 추천 그룹' 줄을 하나씩 내보낸다. 남은 추천(suggested_group_id)이 있으면 바로, 없으면 가공 서버 /recommend
 */
export async function recommendPlan(
  supabase: SupabaseClient,
  groups: ChatGroup[],
): Promise<Plan> {
  const home = groups.find((g) => g.is_default);
  if (!home) return fixed('분류 안 된 기록을 찾지 못했어요.');
  if (home.ai_search_excluded) return fixed(AI_OFF_MESSAGE, 'settings');
  const others = new Map(
    groups.filter((g) => !g.is_default).map((g) => [g.group_id, g.name]),
  );
  if (!others.size)
    return fixed('옮길 그룹이 아직 없어요. 새 그룹을 먼저 만들어 보세요.');

  const { data, error } = await supabase
    .from('information_record')
    .select(
      'record_id, record_type, title, source_url, information_content, status, suggested_group_id, record_file(position, original_name, file_type, file_size)',
    )
    .eq('group_id', home.group_id)
    .neq('status', 'deleting')
    .neq('record_type', 'chat')
    .order('created_at', { ascending: false })
    .limit(COUNT_CAP)
    .returns<UnsortedRow[]>();
  if (error) throw error;
  const all = data ?? [];
  if (!all.length)
    return fixed('분류 안 된 기록이 없어요. 모두 그룹에 들어가 있어요.');
  const rows = all.slice(0, RECOMMEND_LIMIT);
  const rest = all.length - rows.length;

  // 가공 서버 추천은 몇 초씩 걸려 둘씩 동시에 부르고, 줄은 기록 순서대로 내보낸다
  const pick = async (r: UnsortedRow): Promise<string | null> => {
    if (r.status !== 'done') return null;
    if (r.suggested_group_id && others.has(r.suggested_group_id))
      return r.suggested_group_id;
    return recommendGroup(r.record_id);
  };
  return {
    sources: [],
    text: null,
    materials: [],
    action: 'unsorted',
    stream: async function* (signal) {
      yield `분류 안 된 기록 ${rows.length}개에 어울리는 그룹을 골라 봤어요. 옮기기는 빠른 분류 카드에서 할 수 있어요.\n`;
      for (let i = 0; i < rows.length && !signal.aborted; i += CONCURRENCY) {
        const chunk = rows.slice(i, i + CONCURRENCY);
        const ids = await Promise.all(
          chunk.map((r) => pick(r).catch(() => null)),
        );
        for (const [k, r] of chunk.entries()) {
          const title = describeRecord({ ...r, files: r.record_file }).title;
          const id = ids[k];
          yield `\n${recommendLine(title, r.status === 'done', (id && others.get(id)) ?? null)}`;
        }
      }
      if (rest > 0)
        yield `\n\n분류 안 된 기록이 ${all.length >= COUNT_CAP ? `${rest}개 넘게` : `${rest}개`} 더 있어요. 빠른 분류 카드나 기록 표에서 옮길 수 있어요.`;
    },
  };
}
