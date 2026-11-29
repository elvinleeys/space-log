'use server';

import { revalidatePath } from 'next/cache';
import { deleteRecordVectors } from '@/shared/api/qdrant';
import {
  RECORDS_BUCKET,
  createAdminClient,
  createSessionClient,
} from '@/shared/api/supabase/server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** 한 번에 지울 수 있는 기록 수 (목록이 한 번에 보여 주는 개수와 같음) */
const MAX_IDS = 200;

export type DeleteResult =
  { ok: true; deleted: number } | { ok: false; message: string };

/**
 * 고른 기록을 지운다. docs/database.md '기록 삭제 절차' 순서:
 * status deleting → Qdrant 벡터 → Storage 파일 → DB 기록. DB를 마지막에 지워 중간에 실패하면 deleting으로 남는다.
 * 본인 기록만: 조회·변경·삭제는 RLS가 걸린 세션 클라이언트, Storage는 그렇게 확인한 기록의 파일 경로만 비밀키로 지운다
 */
export async function deleteRecords(ids: unknown): Promise<DeleteResult> {
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.length > MAX_IDS ||
    !ids.every((id) => typeof id === 'string' && UUID.test(id))
  )
    return { ok: false, message: '지울 기록을 다시 골라 주세요' };

  const supabase = await createSessionClient();
  const { data: rows, error } = await supabase
    .from('information_record')
    .select('record_id, record_file(file_path)')
    .in('record_id', ids)
    .returns<{ record_id: string; record_file: { file_path: string }[] }[]>();
  if (error || !rows) return fail('조회', error);
  if (rows.length === 0) return { ok: true, deleted: 0 };
  const mine = rows.map((r) => r.record_id);

  // 1. 이때부터 화면·챗봇·검색에서 바로 빠진다
  const marked = await supabase
    .from('information_record')
    .update({ status: 'deleting' })
    .in('record_id', mine);
  if (marked.error) return fail('deleting 표시', marked.error);

  // 2. Qdrant 벡터 (요약본·원문 조각). 실패하면 deleting으로 남기고 Storage·DB는 지우지 않는다
  try {
    await deleteRecordVectors(mine);
  } catch (e) {
    return fail('Qdrant 벡터 삭제', e);
  }

  // 3. Storage 원본 (출처 링크 파일은 가공 뒤 이미 지워졌을 수 있다. 없는 경로는 오류 없이 넘어간다)
  const paths = rows.flatMap((r) => r.record_file.map((f) => f.file_path));
  if (paths.length) {
    const removed = await createAdminClient()
      .storage.from(RECORDS_BUCKET)
      .remove(paths);
    if (removed.error) return fail('Storage 파일 삭제', removed.error);
  }

  // 4. DB (record_file 등은 ON DELETE CASCADE)
  const deleted = await supabase
    .from('information_record')
    .delete()
    .in('record_id', mine);
  if (deleted.error) return fail('DB 삭제', deleted.error);

  revalidatePath('/');
  return { ok: true, deleted: mine.length };
}

function fail(step: string, error: unknown): DeleteResult {
  console.error(`[deleteRecords] ${step} 실패, deleting으로 남김:`, error);
  return {
    ok: false,
    message: '기록을 지우지 못했어요. 잠시 후 다시 시도해 주세요',
  };
}
