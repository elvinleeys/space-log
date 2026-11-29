'use server';

import { revalidatePath } from 'next/cache';
import { setRecordVectorsGroup } from '@/shared/api/qdrant';
import { createSessionClient } from '@/shared/api/supabase/server';
import { nextGroupColor, nextNewGroupName } from '../lib/newGroup';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_IDS = 200;

export type MoveResult =
  | { ok: true; moved: number; groupName: string }
  | { ok: false; message: string };

/**
 * 고른 기록을 그룹으로 옮긴다. target이 'new'면 '새 그룹 N'을 만들어 옮긴다.
 * RLS로 본인 기록·그룹만 다룬다. (group_id, owner_id) 외래 키가 남의 그룹으로 옮기는 것도 막는다.
 * 지우는 중(deleting)인 기록은 옮기지 않는다
 */
export async function moveRecords(
  ids: unknown,
  target: unknown,
): Promise<MoveResult> {
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.length > MAX_IDS ||
    !ids.every((id) => typeof id === 'string' && UUID.test(id)) ||
    !(target === 'new' || (typeof target === 'string' && UUID.test(target)))
  )
    return { ok: false, message: '옮길 기록과 그룹을 다시 골라 주세요' };

  const supabase = await createSessionClient();
  const { data: groups, error: groupsError } = await supabase
    .from('record_group')
    .select('group_id, name, is_default')
    .returns<{ group_id: string; name: string; is_default: boolean }[]>();
  if (groupsError || !groups) return fail('그룹 조회', groupsError);

  let group = groups.find((g) => g.group_id === target);
  if (target === 'new') {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return { ok: false, message: '로그인이 필요해요' };
    const { data: made, error } = await supabase
      .from('record_group')
      .insert({
        owner_id: auth.user.id,
        name: nextNewGroupName(groups.map((g) => g.name)),
        color: nextGroupColor(groups.filter((g) => !g.is_default).length),
        is_default: false,
      })
      .select('group_id, name, is_default')
      .single<{ group_id: string; name: string; is_default: boolean }>();
    if (error || !made) return fail('새 그룹 만들기', error);
    group = made;
  }
  if (!group) return { ok: false, message: '그룹을 찾을 수 없어요' };

  const { data: moved, error } = await supabase
    .from('information_record')
    .update({ group_id: group.group_id })
    .in('record_id', ids)
    .neq('status', 'deleting')
    .select('record_id')
    .returns<{ record_id: string }[]>();
  if (error || !moved) return fail('기록 옮기기', error);

  revalidatePath('/');

  // 옮긴 기록의 벡터 group_id도 바꾼다 (챗봇·MCP 검색 제외가 group_id로 걸러진다, .claude/rules/database.md).
  // DB는 이미 옮겼다(기준 데이터). 실패하면 알리고, 가공 서버는 다음 가공 때 DB의 group_id로 다시 넣는다
  try {
    await setRecordVectorsGroup(
      moved.map((r) => r.record_id),
      group.group_id,
    );
  } catch (e) {
    console.error('[moveRecords] Qdrant group_id 갱신 실패:', e);
    return {
      ok: false,
      message: `기록은 '${group.name}' 그룹으로 옮겼지만 검색 색인을 고치지 못했어요. 잠시 후 다시 옮겨 주세요`,
    };
  }
  return { ok: true, moved: moved.length, groupName: group.name };
}

function fail(step: string, error: unknown): MoveResult {
  console.error(`[moveRecords] ${step} 실패:`, error);
  return {
    ok: false,
    message: '기록을 옮기지 못했어요. 잠시 후 다시 시도해 주세요',
  };
}
