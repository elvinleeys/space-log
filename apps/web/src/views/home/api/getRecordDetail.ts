import 'server-only';
import type {
  InformationRecord,
  RecordFile,
  RecordStatus,
  RecordType,
} from '@space-log/shared';
import { describeRecord, type RecordDetail } from '@/entities/record';
import { createSessionClient } from '@/shared/api/supabase/server';

type AnalysisCols = Pick<
  InformationRecord,
  | 'summary'
  | 'summary_detail'
  | 'analysis_status'
  | 'analyzed_at'
  | 'analyzed_context'
  | 'analysis_moved_at'
>;

interface Row extends AnalysisCols {
  record_id: string;
  record_type: RecordType;
  title: string | null;
  source_url: string | null;
  information_content: string | null;
  original_context: string | null;
  status: RecordStatus;
  error_message: string | null;
  group_id: string;
  created_at: string;
  record_file: Pick<
    RecordFile,
    'position' | 'original_name' | 'file_type' | 'file_size'
  >[];
  record_group: { ai_search_excluded: boolean } | null;
}

/**
 * 기록 상세 (screens/07-record-detail.md). RLS로 본인 기록만 읽고, 없거나 지우는 중이면 null.
 * 시안 상세에는 파일 미리보기가 없어 Storage 주소는 만들지 않는다
 */
export async function getRecordDetail(
  recordId: string,
): Promise<RecordDetail | null> {
  const supabase = await createSessionClient();
  const { data: r, error } = await supabase
    .from('information_record')
    .select(
      'record_id, record_type, title, source_url, information_content, original_context, status, error_message, group_id, created_at, summary, summary_detail, analysis_status, analyzed_at, analyzed_context, analysis_moved_at, record_file(position, original_name, file_type, file_size), record_group!information_record_group_id_owner_id_fkey(ai_search_excluded)',
    )
    .eq('record_id', recordId)
    .neq('status', 'deleting')
    .maybeSingle<Row>();
  if (error) throw error;
  if (!r) return null;

  const { data: siblings, error: sibError } = await supabase
    .from('information_record')
    .select('record_id')
    .eq('group_id', r.group_id)
    .neq('status', 'deleting')
    .order('created_at', { ascending: false })
    .returns<{ record_id: string }[]>();
  if (sibError) throw sibError;

  const d = describeRecord({ ...r, files: r.record_file });
  return {
    record_id: r.record_id,
    record_type: r.record_type,
    title: d.title,
    label: d.label,
    kind: d.kind,
    status: r.status,
    error_message: r.error_message,
    group_id: r.group_id,
    created_at: r.created_at,
    source_url: r.source_url,
    original_context: r.original_context,
    information_content: r.information_content,
    siblings: (siblings ?? []).map((s) => s.record_id),
    summary: r.summary,
    summary_detail: r.summary_detail,
    analysis_status: r.analysis_status,
    analyzed_at: r.analyzed_at,
    analyzed_context: r.analyzed_context,
    analysis_moved_at: r.analysis_moved_at,
    ai_disabled: r.record_group?.ai_search_excluded ?? false,
  };
}
