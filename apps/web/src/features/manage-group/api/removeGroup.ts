'use server';

import { revalidatePath } from 'next/cache';
import { setRecordVectorsGroup } from '@/shared/api/qdrant';
import { removeRecords } from '@/shared/api/removeRecords';
import {
  createAdminClient,
  createSessionClient,
} from '@/shared/api/supabase/server';
import type { GroupResult } from './updateGroup';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** removeRecords에 한 번에 넘기는 수 */
const CHUNK = 200;

/**
 * 그룹 지우기·다른 그룹과 합치기 (screens/04-planet-panel.md).
 * - 기록이 없으면 그냥 지운다
 * - moveTo: 기록을 모두 그 그룹으로 옮기고(Qdrant group_id도) 지운다. '다른 그룹과 합치기'도 이것
 * - withRecords: 기록마다 기록 삭제 절차를 거쳐 지운 뒤 그룹을 지운다
 * '분류 안 된 기록'은 지울 수 없다. 사용자 그룹은 모두 지워도 된다(분류 안 된 기록이 늘 남음, 2026-11-30 결정)
 */
export async function removeGroup(
  groupId: unknown,
  opts: { moveTo?: unknown; withRecords?: unknown } = {},
): Promise<GroupResult> {
  if (typeof groupId !== 'string' || !UUID.test(groupId))
    return { ok: false, message: '그룹을 찾을 수 없어요' };
  const moveTo =
    typeof opts.moveTo === 'string' && UUID.test(opts.moveTo)
      ? opts.moveTo
      : null;

  const supabase = await createSessionClient();
  const { data: groups, error } = await supabase
    .from('record_group')
    .select('group_id, name, is_default')
    .returns<{ group_id: string; name: string; is_default: boolean }[]>();
  if (error || !groups) return fail('그룹 조회', error);
  const group = groups.find((g) => g.group_id === groupId);
  if (!group) return { ok: false, message: '그룹을 찾을 수 없어요' };
  if (group.is_default)
    return { ok: false, message: "'분류 안 된 기록'은 지울 수 없어요" };
  const target = moveTo && groups.find((g) => g.group_id === moveTo);
  if (moveTo && (!target || moveTo === groupId))
    return { ok: false, message: '옮길 그룹을 다시 골라 주세요' };

  // 지우는 중(deleting)인 기록도 그룹을 참조하므로 함께 다룬다 (외래 키가 on delete restrict)
  const { data: records, error: recError } = await supabase
    .from('information_record')
    .select('record_id')
    .eq('group_id', groupId)
    .returns<{ record_id: string }[]>();
  if (recError || !records) return fail('기록 조회', recError);
  const ids = records.map((r) => r.record_id);

  if (ids.length && target) {
    const moved = await supabase
      .from('information_record')
      .update({ group_id: target.group_id })
      .eq('group_id', groupId);
    if (moved.error) return fail('기록 옮기기', moved.error);
    try {
      await setRecordVectorsGroup(ids, target.group_id);
    } catch (e) {
      // DB는 이미 옮겼다. 가공 서버가 다음 가공 때 DB의 group_id로 다시 넣는다
      console.error('[removeGroup] Qdrant group_id 갱신 실패:', e);
    }
  } else if (ids.length && opts.withRecords === true) {
    for (let i = 0; i < ids.length; i += CHUNK) {
      const res = await removeRecords(supabase, ids.slice(i, i + CHUNK));
      if (!res.ok) return fail(`기록 ${res.step}`, res.error);
    }
  } else if (ids.length) {
    return { ok: false, message: '기록을 옮길지 함께 지울지 골라 주세요' };
  }

  // AI가 지운(30일 보관) 기록은 RLS로 보이지 않아 위에서 빠졌다. 외래 키에 걸리지 않게 '분류 안 된 기록'으로 옮긴다.
  // 본인 그룹임은 위 세션 조회(groups)로 확인했으므로 이 그룹 id만 비밀키로 다룬다
  const home = groups.find((g) => g.is_default);
  if (home) {
    const kept = await createAdminClient()
      .from('information_record')
      .update({ group_id: home.group_id })
      .eq('group_id', groupId)
      .not('trashed_at', 'is', null);
    if (kept.error) return fail('보관 중인 기록 옮기기', kept.error);
  }

  const removed = await supabase
    .from('record_group')
    .delete()
    .eq('group_id', groupId);
  if (removed.error) return fail('그룹 삭제', removed.error);
  revalidatePath('/');
  return { ok: true };
}

function fail(step: string, error: unknown): GroupResult {
  console.error(`[removeGroup] ${step} 실패:`, error);
  return {
    ok: false,
    message: '그룹을 지우지 못했어요. 잠시 후 다시 시도해 주세요',
  };
}
