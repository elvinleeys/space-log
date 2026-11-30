'use server';

import { revalidatePath } from 'next/cache';
import { setRecordVectorsGroup } from '@/shared/api/qdrant';
import { removeRecords } from '@/shared/api/removeRecords';
import {
  createAdminClient,
  createSessionClient,
} from '@/shared/api/supabase/server';
import { orphanTrash, trashRecords } from '@/shared/api/trash';
import type { GroupResult } from './updateGroup';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** removeRecords에 한 번에 넘기는 수 */
const CHUNK = 200;

/**
 * 그룹 지우기·다른 그룹과 합치기 (screens/04-planet-panel.md).
 * - 기록이 없으면 그냥 지운다
 * - moveTo: 기록을 모두 그 그룹으로 옮기고(Qdrant group_id도) 지운다. '다른 그룹과 합치기'도 이것
 * - withRecords: 기록을 휴지통으로 옮긴 뒤 그룹을 지운다 (2026-12-01 결정. 휴지통에서는 '없어진 그룹', 되살리면 '분류 안 된 기록')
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
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return { ok: false, message: '다시 로그인해 주세요' };
    try {
      await trashRecords(auth.user.id, ids, 'user');
    } catch (e) {
      return fail('기록 휴지통으로 옮기기', e);
    }
    // 완전 삭제 도중 멈춘(deleting) 기록은 휴지통에 넣지 않으니 마저 지운다 (외래 키)
    const { data: stuck } = await supabase
      .from('information_record')
      .select('record_id')
      .eq('group_id', groupId)
      .eq('status', 'deleting')
      .returns<{ record_id: string }[]>();
    const stuckIds = (stuck ?? []).map((r) => r.record_id);
    for (let i = 0; i < stuckIds.length; i += CHUNK) {
      const res = await removeRecords(supabase, stuckIds.slice(i, i + CHUNK));
      if (!res.ok) return fail(`기록 ${res.step}`, res.error);
    }
  } else if (ids.length) {
    return { ok: false, message: '기록을 옮길지 함께 지울지 골라 주세요' };
  }

  // 휴지통 기록은 RLS로 보이지 않아 위에서 빠졌다. 외래 키에 걸리지 않게 옮긴다:
  // 합치기면 합칠 그룹으로, 아니면 '분류 안 된 기록'으로 옮기고 '없어진 그룹' 표시를 남긴다.
  // 본인 그룹임은 위 세션 조회(groups)로 확인했으므로 이 그룹 id만 비밀키로 다룬다
  const home = groups.find((g) => g.is_default);
  const { data: me } = await supabase.auth.getUser();
  if (me.user && target) {
    const kept = await createAdminClient()
      .from('information_record')
      .update({ group_id: target.group_id })
      .eq('owner_id', me.user.id)
      .eq('group_id', groupId)
      .not('trashed_at', 'is', null);
    if (kept.error) return fail('휴지통 기록 옮기기', kept.error);
  } else if (me.user && home) {
    try {
      await orphanTrash(me.user.id, groupId, home.group_id);
    } catch (e) {
      return fail('휴지통 기록 옮기기', e);
    }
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
