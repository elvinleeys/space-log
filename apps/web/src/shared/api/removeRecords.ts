import type { SupabaseClient } from '@supabase/supabase-js';
import { deleteRecordVectors } from './qdrant';
import { RECORDS_BUCKET, createAdminClient } from './supabase/server';

/**
 * 기록을 지운다. docs/database.md '기록 삭제 절차' 순서:
 * status deleting → Qdrant 벡터 → Storage 파일 → DB 기록. DB를 마지막에 지워 중간에 실패하면 deleting으로 남는다.
 * supabase는 RLS가 걸린 세션 클라이언트라 본인 기록만 다룬다. Storage는 그렇게 확인한 기록의 파일 경로만 비밀키로 지운다.
 * 기록 지우기(features/delete-records)와 그룹을 기록까지 지우기(features/manage-group)가 같이 쓴다
 */
export async function removeRecords(
  supabase: SupabaseClient,
  ids: string[],
): Promise<
  { ok: true; deleted: number } | { ok: false; step: string; error: unknown }
> {
  const { data: rows, error } = await supabase
    .from('information_record')
    .select('record_id, record_file(file_path)')
    .in('record_id', ids)
    .returns<{ record_id: string; record_file: { file_path: string }[] }[]>();
  if (error || !rows) return { ok: false, step: '조회', error };
  if (rows.length === 0) return { ok: true, deleted: 0 };
  const mine = rows.map((r) => r.record_id);

  // 1. 이때부터 화면·챗봇·검색에서 바로 빠진다
  const marked = await supabase
    .from('information_record')
    .update({ status: 'deleting' })
    .in('record_id', mine);
  if (marked.error)
    return { ok: false, step: 'deleting 표시', error: marked.error };

  // 2. Qdrant 벡터 (요약본·원문 조각). 실패하면 deleting으로 남기고 Storage·DB는 지우지 않는다
  try {
    await deleteRecordVectors(mine);
  } catch (e) {
    return { ok: false, step: 'Qdrant 벡터 삭제', error: e };
  }

  // 3. Storage 원본 (출처 링크 파일은 가공 뒤 이미 지워졌을 수 있다. 없는 경로는 오류 없이 넘어간다)
  const paths = rows.flatMap((r) => r.record_file.map((f) => f.file_path));
  if (paths.length) {
    const removed = await createAdminClient()
      .storage.from(RECORDS_BUCKET)
      .remove(paths);
    if (removed.error)
      return { ok: false, step: 'Storage 파일 삭제', error: removed.error };
  }

  // 4. DB (record_file 등은 ON DELETE CASCADE)
  const deleted = await supabase
    .from('information_record')
    .delete()
    .in('record_id', mine);
  if (deleted.error)
    return { ok: false, step: 'DB 삭제', error: deleted.error };
  return { ok: true, deleted: mine.length };
}
