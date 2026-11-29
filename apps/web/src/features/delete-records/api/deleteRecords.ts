'use server';

import { revalidatePath } from 'next/cache';
import { removeRecords } from '@/shared/api/removeRecords';
import { createSessionClient } from '@/shared/api/supabase/server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** 한 번에 지울 수 있는 기록 수 (목록이 한 번에 보여 주는 개수와 같음) */
const MAX_IDS = 200;

export type DeleteResult =
  { ok: true; deleted: number } | { ok: false; message: string };

/** 고른 기록을 지운다 (절차는 shared/api/removeRecords: deleting → Qdrant → Storage → DB) */
export async function deleteRecords(ids: unknown): Promise<DeleteResult> {
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.length > MAX_IDS ||
    !ids.every((id) => typeof id === 'string' && UUID.test(id))
  )
    return { ok: false, message: '지울 기록을 다시 골라 주세요' };

  const supabase = await createSessionClient();
  const res = await removeRecords(supabase, ids);
  if (!res.ok) return fail(res.step, res.error);
  revalidatePath('/');
  return { ok: true, deleted: res.deleted };
}

function fail(step: string, error: unknown): DeleteResult {
  console.error(`[deleteRecords] ${step} 실패, deleting으로 남김:`, error);
  return {
    ok: false,
    message: '기록을 지우지 못했어요. 잠시 후 다시 시도해 주세요',
  };
}
