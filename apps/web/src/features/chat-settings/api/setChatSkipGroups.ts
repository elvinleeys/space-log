'use server';

import { revalidatePath } from 'next/cache';
import { createSessionClient } from '@/shared/api/supabase/server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 챗봇 설정 '챗봇이 읽지 않을 그룹' (화면정의서 F-23). 고른 그룹만 'AI 활용 꺼짐'(ai_search_excluded)으로 두고 나머지는 켠다.
 * 꺼진 그룹의 기록은 챗봇 답·출처에서 빠지고 AI 분석·AI 추천도 막힌다. 자동 가공은 그대로. RLS로 본인 그룹만 바뀐다
 */
export async function setChatSkipGroups(
  groupIds: unknown,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (
    !Array.isArray(groupIds) ||
    !groupIds.every((id) => typeof id === 'string' && UUID.test(id))
  )
    return { ok: false, message: '그룹을 다시 골라 주세요' };
  const supabase = await createSessionClient();
  const ids = groupIds as string[];
  const on = ids.length
    ? await supabase
        .from('record_group')
        .update({ ai_search_excluded: true })
        .in('group_id', ids)
        // '분류 안 된 기록'은 끌 수 없다 (DB 제약도 막는다, 2026-11-30 결정)
        .eq('is_default', false)
    : { error: null };
  let offQuery = supabase
    .from('record_group')
    .update({ ai_search_excluded: false })
    .eq('ai_search_excluded', true);
  if (ids.length)
    offQuery = offQuery.not('group_id', 'in', `(${ids.join(',')})`);
  const off = await offQuery;
  if (on.error || off.error) {
    console.error('[setChatSkipGroups] 저장 실패:', on.error ?? off.error);
    return {
      ok: false,
      message: '설정을 저장하지 못했어요. 잠시 후 다시 시도해 주세요',
    };
  }
  revalidatePath('/');
  return { ok: true };
}
