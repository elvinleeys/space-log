import 'server-only';
import type {
  ChatSource,
  InformationRecord,
  RecordFile,
} from '@space-log/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { summaryOf, type ChatMaterial } from '@/entities/chat';
import { describeRecord } from '@/entities/record';
import { addedMonthDay } from '@/shared/lib/period';

/** 출처 카드 최대 개수 (2026-11-30 결정) */
export const SOURCE_LIMIT = 3;
/** 답 재료로 보내는 기록 수 상한 (검색) */
export const MATERIAL_LIMIT = 8;
/** 기간 정리에서 읽는 기록 수 상한 */
export const PERIOD_LIMIT = 40;

/** 기록과 소속 그룹을 함께 읽는 칸. 소속 그룹은 외래 키 이름으로 고른다 (추천 그룹 연결과 겹침) */
export const RECORD_COLS =
  'record_id, record_type, title, source_url, information_content, original_context, status, created_at, summary_detail, record_file(position, original_name, file_type, file_size), record_group!information_record_group_id_owner_id_fkey(name, color, is_default, ai_search_excluded)';

export type ChatRecordRow = Pick<
  InformationRecord,
  | 'record_id'
  | 'record_type'
  | 'title'
  | 'source_url'
  | 'information_content'
  | 'original_context'
  | 'status'
  | 'created_at'
  | 'summary_detail'
> & {
  record_file: Pick<
    RecordFile,
    'position' | 'original_name' | 'file_type' | 'file_size'
  >[];
  record_group: {
    name: string;
    color: string | null;
    is_default: boolean;
    ai_search_excluded: boolean;
  } | null;
};

/** 'AI 활용 꺼짐' 그룹의 기록은 답·출처에 쓰지 않는다 (F9) */
export const usable = (r: ChatRecordRow) =>
  r.status !== 'deleting' && !r.record_group?.ai_search_excluded;

export function toSource(r: ChatRecordRow): ChatSource {
  const d = describeRecord({ ...r, files: r.record_file });
  return {
    record_id: r.record_id,
    title: d.title,
    group_name: r.record_group?.name ?? '',
    group_color: r.record_group?.color ?? null,
    group_is_default: r.record_group?.is_default ?? false,
    created_at: r.created_at,
    kind: d.kind,
  };
}

export function toMaterial(r: ChatRecordRow): ChatMaterial {
  const d = describeRecord({ ...r, files: r.record_file });
  const body =
    r.record_type === 'memo' || r.record_type === 'highlight'
      ? (r.information_content ?? '')
      : '';
  return {
    title: d.title,
    kind: `${d.label} · ${d.kind}`,
    group: r.record_group?.name ?? '',
    added: addedMonthDay(r.created_at),
    summary: summaryOf(r.summary_detail),
    body,
    memo: r.original_context ?? '',
  };
}

/** id 순서를 지키며 기록을 읽는다 (RLS로 본인 기록만, 없거나 지우는 중·꺼진 그룹은 뺀다) */
export async function loadRecords(
  supabase: SupabaseClient,
  ids: string[],
): Promise<ChatRecordRow[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from('information_record')
    .select(RECORD_COLS)
    .in('record_id', ids)
    .returns<ChatRecordRow[]>();
  if (error) throw error;
  const byId = new Map((data ?? []).map((r) => [r.record_id, r]));
  return ids.flatMap((id) => {
    const r = byId.get(id);
    return r && usable(r) ? [r] : [];
  });
}
