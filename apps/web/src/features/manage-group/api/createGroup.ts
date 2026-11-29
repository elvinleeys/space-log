'use server';

import {
  GROUP_COLORS,
  GROUP_SHAPES,
  validateGroupName,
} from '@space-log/shared';
import { revalidatePath } from 'next/cache';
import { createSessionClient } from '@/shared/api/supabase/server';

export type CreateGroupResult =
  { ok: true; groupId: string; name: string } | { ok: false; message: string };

/**
 * 새 그룹 만들기 (목록 창 '+ 새 그룹', screens/04-planet-panel.md): 이름·색상 7가지·모양 5가지.
 * 같은 이름의 그룹은 만들 수 없다('분류 안 된 기록' 포함). RLS로 본인 그룹만 본다
 */
export async function createGroup(input: {
  name?: unknown;
  color?: unknown;
  shape?: unknown;
}): Promise<CreateGroupResult> {
  const checked = validateGroupName(input.name);
  if (!checked.ok) return { ok: false, message: checked.message };
  if (!(GROUP_COLORS as readonly unknown[]).includes(input.color))
    return { ok: false, message: '색을 다시 골라 주세요' };
  if (!(GROUP_SHAPES as readonly unknown[]).includes(input.shape))
    return { ok: false, message: '모양을 다시 골라 주세요' };

  const supabase = await createSessionClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: '로그인이 필요해요' };
  const { data: groups, error } = await supabase
    .from('record_group')
    .select('name')
    .returns<{ name: string }[]>();
  if (error || !groups) return fail('그룹 조회', error);
  // shortcut: DB에 이름 중복 제약이 없어 동시에 온 같은 이름 요청은 둘 다 만들어질 수 있다 (POST /api/groups와 같음)
  if (groups.some((g) => g.name.trim() === checked.name))
    return { ok: false, message: '같은 이름의 그룹이 이미 있어요' };

  const { data: made, error: insertError } = await supabase
    .from('record_group')
    .insert({
      owner_id: auth.user.id,
      name: checked.name,
      color: input.color,
      shape: input.shape,
      is_default: false,
    })
    .select('group_id')
    .single<{ group_id: string }>();
  if (insertError || !made) return fail('그룹 만들기', insertError);
  revalidatePath('/');
  return { ok: true, groupId: made.group_id, name: checked.name };
}

function fail(step: string, error: unknown): CreateGroupResult {
  console.error(`[createGroup] ${step} 실패:`, error);
  return {
    ok: false,
    message: '그룹을 만들지 못했어요. 잠시 후 다시 시도해 주세요',
  };
}
