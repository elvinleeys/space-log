import 'server-only';
import type {
  CollectedFrom,
  RecordFile,
  RecordStatus,
  RecordType,
} from '@space-log/shared';
import { describeRecord, type RecordListItem } from '@/entities/record';
import { createSessionClient } from '@/shared/api/supabase/server';
import { searchFilter } from '../lib/searchFilter';

/** 한 번에 불러오는 개수 (명세 [확인 필요]: 사용자와 정한 기본값, 더 불러오기는 다음 작업) */
export const RECORD_LIMIT = 200;

interface Row {
  record_id: string;
  record_type: RecordType;
  title: string | null;
  source_url: string | null;
  information_content: string | null;
  status: RecordStatus;
  group_id: string;
  created_at: string;
  collected_from: CollectedFrom;
  record_file: Pick<
    RecordFile,
    'position' | 'original_name' | 'file_type' | 'file_size'
  >[];
}

/**
 * 홈 기록 표. 최근 넣은 순, RLS로 본인 기록만, 지우는 중(deleting)인 기록은 뺀다.
 * truncated: RECORD_LIMIT개보다 많아 일부만 보여 주는지
 */
export async function listRecords(opts: {
  time: { start: string; end: string } | null;
  groupId: string | null;
  query: string;
}): Promise<{ items: RecordListItem[]; truncated: boolean }> {
  const supabase = await createSessionClient();
  let q = supabase
    .from('information_record')
    .select(
      'record_id, record_type, title, source_url, information_content, status, group_id, created_at, collected_from, record_file(position, original_name, file_type, file_size)',
    )
    .neq('status', 'deleting')
    .order('created_at', { ascending: false })
    .limit(RECORD_LIMIT + 1);
  if (opts.time)
    q = q.gte('created_at', opts.time.start).lt('created_at', opts.time.end);
  if (opts.groupId) q = q.eq('group_id', opts.groupId);
  const filter = searchFilter(opts.query);
  if (filter) q = q.or(filter);

  const { data, error } = await q.returns<Row[]>();
  if (error) throw error;

  const rows = data ?? [];
  return {
    truncated: rows.length > RECORD_LIMIT,
    items: rows.slice(0, RECORD_LIMIT).map((r) => {
      const d = describeRecord({ ...r, files: r.record_file });
      return {
        record_id: r.record_id,
        record_type: r.record_type,
        title: d.title,
        kind: d.kind,
        by_ai: r.collected_from === 'mcp',
        file_type: d.firstFileType,
        status: r.status,
        group_id: r.group_id,
        created_at: r.created_at,
      };
    }),
  };
}
