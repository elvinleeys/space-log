'use server';

import { revalidatePath } from 'next/cache';
import { createSessionClient } from '@/shared/api/supabase/server';
import { purgeTrash, restoreRecords, trashRecords } from '@/shared/api/trash';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** 한 번에 다룰 수 있는 기록 수 (목록이 한 번에 보여 주는 개수와 같음) */
const MAX_IDS = 200;

export type DeleteResult =
  { ok: true; deleted: number } | { ok: false; message: string };

const validIds = (ids: unknown): ids is string[] =>
  Array.isArray(ids) &&
  ids.length > 0 &&
  ids.length <= MAX_IDS &&
  ids.every((id) => typeof id === 'string' && UUID.test(id));

/** 휴지통은 RLS로 보이지 않아 비밀키로 다루므로, 세션으로 사용자를 먼저 확인한다 */
async function ownerId(): Promise<string | null> {
  const { data } = await (await createSessionClient()).auth.getUser();
  return data.user?.id ?? null;
}

/** 고른 기록을 휴지통으로 옮긴다 (30일 뒤 가공 서버가 기록 삭제 절차로 지움, 2026-12-01 결정) */
export async function deleteRecords(ids: unknown): Promise<DeleteResult> {
  if (!validIds(ids))
    return { ok: false, message: '지울 기록을 다시 골라 주세요' };
  const owner = await ownerId();
  if (!owner) return { ok: false, message: '다시 로그인해 주세요' };
  try {
    const n = await trashRecords(owner, ids, 'user');
    revalidatePath('/');
    return { ok: true, deleted: n };
  } catch (e) {
    console.error('[deleteRecords] 휴지통으로 옮기기 실패:', e);
    return {
      ok: false,
      message: '기록을 지우지 못했어요. 잠시 후 다시 시도해 주세요',
    };
  }
}

/** 휴지통에서 완전 삭제 (deleting → Qdrant → Storage → DB). 휴지통에 있는 내 기록만 */
export async function purgeRecords(ids: unknown): Promise<DeleteResult> {
  if (!validIds(ids))
    return { ok: false, message: '지울 기록을 다시 골라 주세요' };
  const owner = await ownerId();
  if (!owner) return { ok: false, message: '다시 로그인해 주세요' };
  const res = await purgeTrash(owner, ids);
  if (!res.ok) {
    console.error(`[purgeRecords] ${res.step} 실패:`, res.error);
    return {
      ok: false,
      message: '기록을 지우지 못했어요. 잠시 후 다시 시도해 주세요',
    };
  }
  revalidatePath('/');
  return { ok: true, deleted: res.deleted };
}

export type RestoreResult =
  | { ok: true; message: string; restored: number }
  | { ok: false; message: string };

/** 휴지통에서 되살리기. 원래 그룹(없어졌으면 '분류 안 된 기록')으로, 토스트 문구를 함께 돌려준다 */
export async function restoreTrash(ids: unknown): Promise<RestoreResult> {
  if (!validIds(ids))
    return { ok: false, message: '되살릴 기록을 다시 골라 주세요' };
  const owner = await ownerId();
  if (!owner) return { ok: false, message: '다시 로그인해 주세요' };
  try {
    const done = await restoreRecords(owner, ids);
    revalidatePath('/');
    return { ok: true, message: restoredMessage(done), restored: done.length };
  } catch (e) {
    console.error('[restoreTrash] 되살리기 실패:', e);
    return {
      ok: false,
      message: '되살리지 못했어요. 잠시 후 다시 시도해 주세요',
    };
  }
}

function restoredMessage(
  done: { title: string | null; group: string; lost: boolean }[],
): string {
  if (done.length !== 1) return `${done.length}개를 되살렸어요`;
  const [r] = done;
  const title = r.title?.trim() || '기록';
  const name = `'${title}'${objectParticle(title)}`;
  return r.lost
    ? `원래 그룹이 없어서 ${name} ${toGroup(r.group)} 되살렸어요`
    : `${name} ${toGroup(r.group)} 되살렸어요`;
}

/** '제품 기획으로', '읽은 것들로' (받침이 없거나 ㄹ이면 '로') */
function toGroup(name: string): string {
  const c = name.charCodeAt(name.length - 1) - 0xac00;
  const jong = c >= 0 && c <= 11171 ? c % 28 : 0;
  return `${name}${jong && jong !== 8 ? '으로' : '로'}`;
}

/** 받침이 있으면 '을', 없거나 한글이 아니면 '를' */
function objectParticle(word: string): string {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 !== 0 ? '을' : '를';
}
