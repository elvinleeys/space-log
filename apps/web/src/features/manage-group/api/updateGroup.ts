'use server';

import {
  DEFAULT_GROUP_COLOR,
  GROUP_COLORS,
  GROUP_SHAPES,
  validateGroupName,
} from '@space-log/shared';
import { revalidatePath } from 'next/cache';
import { createSessionClient } from '@/shared/api/supabase/server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type GroupResult = { ok: true } | { ok: false; message: string };

/**
 * 그룹 이름·색·모양 바꾸기 (screens/04-planet-panel.md '그룹 수정', 그룹 창 '이름').
 * RLS로 본인 그룹만. '분류 안 된 기록'은 이름·색·모양을 모두 바꿀 수 없다 (QA 2026-11-30). 같은 이름의 그룹은 만들 수 없다
 */
export async function updateGroup(
  groupId: unknown,
  patch: { name?: unknown; color?: unknown; shape?: unknown },
): Promise<GroupResult> {
  if (typeof groupId !== 'string' || !UUID.test(groupId))
    return { ok: false, message: '그룹을 찾을 수 없어요' };
  const values: { name?: string; color?: string; shape?: string } = {};
  if (patch.color !== undefined) {
    const colors: readonly unknown[] = [...GROUP_COLORS, DEFAULT_GROUP_COLOR];
    if (!colors.includes(patch.color))
      return { ok: false, message: '색을 다시 골라 주세요' };
    values.color = patch.color as string;
  }
  if (patch.shape !== undefined) {
    if (!(GROUP_SHAPES as readonly unknown[]).includes(patch.shape))
      return { ok: false, message: '모양을 다시 골라 주세요' };
    values.shape = patch.shape as string;
  }

  const supabase = await createSessionClient();
  const { data: groups, error } = await supabase
    .from('record_group')
    .select('group_id, name, is_default')
    .returns<{ group_id: string; name: string; is_default: boolean }[]>();
  if (error || !groups) return fail('그룹 조회', error);
  const group = groups.find((g) => g.group_id === groupId);
  if (!group) return { ok: false, message: '그룹을 찾을 수 없어요' };
  if (group.is_default && (values.color || values.shape))
    return {
      ok: false,
      message: "'분류 안 된 기록'은 색과 모양을 바꿀 수 없어요",
    };

  if (patch.name !== undefined) {
    const checked = validateGroupName(patch.name);
    if (!checked.ok) return { ok: false, message: checked.message };
    if (checked.name !== group.name) {
      if (group.is_default)
        return {
          ok: false,
          message: "'분류 안 된 기록'은 이름을 바꿀 수 없어요",
        };
      // shortcut: DB에 이름 중복 제약이 없어 동시에 온 같은 이름 요청은 둘 다 저장될 수 있다 (POST /api/groups와 같음)
      if (
        groups.some(
          (g) => g.group_id !== groupId && g.name.trim() === checked.name,
        )
      )
        return { ok: false, message: '같은 이름의 그룹이 이미 있어요' };
      values.name = checked.name;
    }
  }
  if (!Object.keys(values).length) return { ok: true };

  const saved = await supabase
    .from('record_group')
    .update(values)
    .eq('group_id', groupId);
  if (saved.error) return fail('그룹 저장', saved.error);
  revalidatePath('/');
  return { ok: true };
}

function fail(step: string, error: unknown): GroupResult {
  console.error(`[updateGroup] ${step} 실패:`, error);
  return {
    ok: false,
    message: '그룹을 저장하지 못했어요. 잠시 후 다시 시도해 주세요',
  };
}
