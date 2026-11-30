import 'server-only';
import type { RecordFile, RecordType } from '@space-log/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setRecordVectorsGroup } from './qdrant';
import { removeRecords } from './removeRecords';
import { createAdminClient } from './supabase/server';

/**
 * 휴지통 (2026-12-01 결정). 지운 기록은 trashed_at을 남겨 30일 보관하고, select RLS가 일반 화면·검색·챗봇에서 숨긴다.
 * 그래서 휴지통 기록을 읽고 되살리고 완전히 지우는 일은 여기서만 비밀키로 하고, 모든 조회에 owner_id를 건다.
 * ownerId는 호출하는 쪽이 세션(또는 MCP 토큰)으로 확인한 사용자여야 한다
 */

export interface TrashRow {
  record_id: string;
  record_type: RecordType;
  title: string | null;
  source_url: string | null;
  information_content: string | null;
  original_context: string | null;
  group_id: string;
  created_at: string;
  trashed_at: string;
  trashed_by: string | null;
  trash_group_lost: boolean;
  record_file: Pick<
    RecordFile,
    'position' | 'original_name' | 'file_type' | 'file_size'
  >[];
}

const COLS =
  'record_id, record_type, title, source_url, information_content, original_context, group_id, created_at, trashed_at, trashed_by, trash_group_lost, record_file(position, original_name, file_type, file_size)';

/** 내 휴지통 (최근 지운 순). 검색어가 있으면 제목·출처·메모로 거른다 (searchFilter와 같은 or 조건) */
export async function listTrash(
  ownerId: string,
  filter: string | null = null,
  db: SupabaseClient = createAdminClient(),
): Promise<TrashRow[]> {
  let q = db
    .from('information_record')
    .select(COLS)
    .eq('owner_id', ownerId)
    .not('trashed_at', 'is', null)
    .neq('status', 'deleting')
    .order('trashed_at', { ascending: false })
    .limit(500);
  if (filter) q = q.or(filter);
  const { data, error } = await q.returns<TrashRow[]>();
  if (error) throw error;
  return data ?? [];
}

/** 휴지통 기록 하나 (상세). 내 기록이 아니거나 휴지통에 없으면 null */
export async function getTrashed(
  ownerId: string,
  recordId: string,
  db: SupabaseClient = createAdminClient(),
): Promise<TrashRow | null> {
  const { data, error } = await db
    .from('information_record')
    .select(COLS)
    .eq('owner_id', ownerId)
    .eq('record_id', recordId)
    .not('trashed_at', 'is', null)
    .neq('status', 'deleting')
    .maybeSingle<TrashRow>();
  if (error) throw error;
  return data;
}

export async function countTrash(
  ownerId: string,
  db: SupabaseClient = createAdminClient(),
): Promise<number> {
  const { count, error } = await db
    .from('information_record')
    .select('record_id', { count: 'exact', head: true })
    .eq('owner_id', ownerId)
    .not('trashed_at', 'is', null)
    .neq('status', 'deleting');
  if (error) throw error;
  return count ?? 0;
}

/**
 * 휴지통에 넣는다. by: 'user'(직접 지움) 또는 AI 앱 이름.
 * Qdrant 벡터·Storage 파일은 그대로 둔다 (되살릴 수 있게. 검색은 DB 재확인에서 빠진다). 넣은 개수
 */
export async function trashRecords(
  ownerId: string,
  ids: string[],
  by: string,
  db: SupabaseClient = createAdminClient(),
): Promise<number> {
  if (!ids.length) return 0;
  const { data, error } = await db
    .from('information_record')
    .update({ trashed_at: new Date().toISOString(), trashed_by: by })
    .eq('owner_id', ownerId)
    .in('record_id', ids)
    .is('trashed_at', null)
    .neq('status', 'deleting')
    .select('record_id');
  if (error) throw error;
  return data?.length ?? 0;
}

export interface Restored {
  record_id: string;
  title: string | null;
  /** 되살아간 그룹 이름 */
  group: string;
  /** 원래 그룹이 없어져 '분류 안 된 기록'으로 갔으면 true */
  lost: boolean;
}

/** 되살리기: 원래 그룹으로 (없어졌으면 이미 옮겨 둔 '분류 안 된 기록'). 되살린 기록들 */
export async function restoreRecords(
  ownerId: string,
  ids: string[],
  db: SupabaseClient = createAdminClient(),
): Promise<Restored[]> {
  if (!ids.length) return [];
  // 토스트에 쓸 제목·그룹·'없어진 그룹' 여부는 바꾸기 전에 읽는다
  const { data: rows, error } = await db
    .from('information_record')
    .select(
      'record_id, title, trash_group_lost, record_group!information_record_group_id_owner_id_fkey(name)',
    )
    .eq('owner_id', ownerId)
    .in('record_id', ids)
    .not('trashed_at', 'is', null)
    .neq('status', 'deleting')
    .returns<
      {
        record_id: string;
        title: string | null;
        trash_group_lost: boolean;
        record_group: { name: string } | null;
      }[]
    >();
  if (error) throw error;
  if (!rows?.length) return [];
  const updated = await db
    .from('information_record')
    .update({ trashed_at: null, trashed_by: null, trash_group_lost: false })
    .eq('owner_id', ownerId)
    .in(
      'record_id',
      rows.map((r) => r.record_id),
    );
  if (updated.error) throw updated.error;
  return rows.map((r) => ({
    record_id: r.record_id,
    title: r.title,
    group: r.record_group?.name ?? '분류 안 된 기록',
    lost: r.trash_group_lost,
  }));
}

/** 완전 삭제: 내 휴지통 기록만 기록 삭제 절차(deleting → Qdrant → Storage → DB)로 지운다 */
export async function purgeTrash(
  ownerId: string,
  ids: string[],
  db: SupabaseClient = createAdminClient(),
): Promise<
  { ok: true; deleted: number } | { ok: false; step: string; error: unknown }
> {
  if (!ids.length) return { ok: true, deleted: 0 };
  const { data, error } = await db
    .from('information_record')
    .select('record_id')
    .eq('owner_id', ownerId)
    .in('record_id', ids)
    .not('trashed_at', 'is', null)
    .returns<{ record_id: string }[]>();
  if (error) return { ok: false, step: '휴지통 확인', error };
  const mine = (data ?? []).map((r) => r.record_id);
  if (!mine.length) return { ok: true, deleted: 0 };
  return removeRecords(db, mine);
}

/**
 * 그룹을 지우기 전에: 그 그룹의 휴지통 기록을 '분류 안 된 기록'으로 옮기고 '없어진 그룹' 표시를 남긴다.
 * 외래 키(group_id) 때문에 옮겨야 하고, 되살리면 '분류 안 된 기록'으로 간다. Qdrant group_id도 함께 바꾼다
 */
export async function orphanTrash(
  ownerId: string,
  groupId: string,
  homeGroupId: string,
  db: SupabaseClient = createAdminClient(),
): Promise<void> {
  const { data, error } = await db
    .from('information_record')
    .update({ group_id: homeGroupId, trash_group_lost: true })
    .eq('owner_id', ownerId)
    .eq('group_id', groupId)
    .not('trashed_at', 'is', null)
    .select('record_id')
    .returns<{ record_id: string }[]>();
  if (error) throw error;
  await setRecordVectorsGroup(
    (data ?? []).map((r) => r.record_id),
    homeGroupId,
  );
}
