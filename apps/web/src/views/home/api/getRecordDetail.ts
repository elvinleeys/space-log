import 'server-only';
import type {
  CollectedFrom,
  InformationRecord,
  RecordFile,
  RecordStatus,
  RecordType,
} from '@space-log/shared';
import { describeRecord, type RecordDetail } from '@/entities/record';
import { findRelatedRecords } from '@/shared/api/qdrant';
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
  collected_from: CollectedFrom;
  record_file: Pick<
    RecordFile,
    'position' | 'original_name' | 'file_type' | 'file_size'
  >[];
  record_group: { ai_search_excluded: boolean } | null;
}

/** 다른 기록의 제목·그룹을 읽을 때 쓰는 칸 (함께 볼 만한 기록, 돌아가기 띠) */
const BRIEF =
  'record_id, record_type, title, source_url, information_content, group_id, record_file(position, original_name, file_type, file_size)';
type Brief = Pick<
  Row,
  | 'record_id'
  | 'record_type'
  | 'title'
  | 'source_url'
  | 'information_content'
  | 'group_id'
  | 'record_file'
>;
const briefOf = (b: Brief) => ({
  record_id: b.record_id,
  title: describeRecord({ ...b, files: b.record_file }).title,
  group_id: b.group_id,
});

/**
 * 기록 상세 (screens/07-record-detail.md). RLS로 본인 기록만 읽고, 없거나 지우는 중이면 null.
 * 시안 상세에는 파일 미리보기가 없어 Storage 주소는 만들지 않는다.
 * fromId: '함께 볼 만한 기록'으로 넘어오기 전 기록 (돌아가기 띠). 지워졌으면 띠를 보이지 않는다
 */
export async function getRecordDetail(
  recordId: string,
  fromId: string | null = null,
): Promise<RecordDetail | null> {
  const supabase = await createSessionClient();
  const { data: r, error } = await supabase
    .from('information_record')
    .select(
      'record_id, record_type, title, source_url, information_content, original_context, status, error_message, group_id, created_at, collected_from, summary, summary_detail, analysis_status, analyzed_at, analyzed_context, analysis_moved_at, record_file(position, original_name, file_type, file_size), record_group!information_record_group_id_owner_id_fkey(ai_search_excluded)',
    )
    .eq('record_id', recordId)
    .neq('status', 'deleting')
    .maybeSingle<Row>();
  if (error) throw error;
  if (!r) return null;

  // 함께 볼 만한 기록: AI 분석이 있어 요약본 벡터가 있는 기록만 (F-15)
  const hasAnalysis =
    r.analysis_status === 'done' && (!!r.summary || !!r.summary_detail);
  const [sibRes, relatedIds] = await Promise.all([
    supabase
      .from('information_record')
      .select('record_id')
      .eq('group_id', r.group_id)
      .neq('status', 'deleting')
      .order('created_at', { ascending: false })
      .returns<{ record_id: string }[]>(),
    hasAnalysis ? findRelatedRecords(recordId) : Promise.resolve([]),
  ]);
  if (sibRes.error) throw sibRes.error;
  const siblings = sibRes.data;

  // 검색 결과와 지나온 기록은 DB에서 다시 확인한다 (없거나 지우는 중이면 뺀다)
  const lookIds = [...new Set([...relatedIds, ...(fromId ? [fromId] : [])])];
  const { data: briefs, error: briefError } = lookIds.length
    ? await supabase
        .from('information_record')
        .select(BRIEF)
        .in('record_id', lookIds)
        .neq('status', 'deleting')
        .returns<Brief[]>()
    : { data: [] as Brief[], error: null };
  if (briefError) throw briefError;
  const byId = new Map((briefs ?? []).map((b) => [b.record_id, briefOf(b)]));

  const d = describeRecord({ ...r, files: r.record_file });
  return {
    record_id: r.record_id,
    record_type: r.record_type,
    title: d.title,
    label: d.label,
    kind: d.kind,
    by_ai: r.collected_from === 'mcp',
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
    related: relatedIds.flatMap((id) => byId.get(id) ?? []),
    from: (fromId && byId.get(fromId)) || null,
    trash: null,
  };
}
