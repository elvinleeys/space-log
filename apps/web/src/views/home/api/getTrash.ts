import 'server-only';
import {
  describeRecord,
  type RecordDetail,
  type TrashItem,
} from '@/entities/record';
import { createSessionClient } from '@/shared/api/supabase/server';
import {
  countTrash,
  getTrashed,
  listTrash,
  type TrashRow,
} from '@/shared/api/trash';
import { searchFilter } from '../lib/searchFilter';

/** 휴지통은 비밀키로 읽으므로 세션 사용자를 먼저 확인한다. 로그인 전이면 null */
async function ownerId(): Promise<string | null> {
  const { data } = await (await createSessionClient()).auth.getUser();
  return data.user?.id ?? null;
}

const itemOf = (r: TrashRow): TrashItem => {
  const d = describeRecord({ ...r, files: r.record_file });
  return {
    record_id: r.record_id,
    record_type: r.record_type,
    title: d.title,
    label: d.label,
    file_type: d.firstFileType,
    trashed_at: r.trashed_at,
    trashed_by: r.trashed_by,
    group_id: r.group_id,
    group_lost: r.trash_group_lost,
  };
};

/** 목록 창 휴지통 줄의 개수 (검색·기간과 상관없이) */
export async function trashCount(): Promise<number> {
  const owner = await ownerId();
  return owner ? countTrash(owner) : 0;
}

/** 휴지통 목록 (최근 지운 순). 검색어는 홈 검색과 같은 칸으로 거르고, 기간은 적용하지 않는다 */
export async function getTrash(query: string): Promise<TrashItem[]> {
  const owner = await ownerId();
  if (!owner) return [];
  return (await listTrash(owner, searchFilter(query))).map(itemOf);
}

/**
 * 휴지통 기록 상세. siblings는 휴지통 목록 순서 (‹ n / n ›). 휴지통에 없으면 null.
 * AI 분석·함께 볼 만한 기록은 휴지통에서 보이지 않으므로 비워 둔다
 */
export async function getTrashDetail(
  recordId: string,
  siblings: string[],
): Promise<RecordDetail | null> {
  const owner = await ownerId();
  if (!owner) return null;
  const r = await getTrashed(owner, recordId);
  if (!r) return null;
  const d = describeRecord({ ...r, files: r.record_file });
  return {
    record_id: r.record_id,
    record_type: r.record_type,
    title: d.title,
    label: d.label,
    kind: d.kind,
    by_ai: false,
    status: 'done',
    error_message: null,
    group_id: r.group_id,
    created_at: r.created_at,
    source_url: r.source_url,
    original_context: r.original_context,
    information_content: r.information_content,
    siblings,
    summary: null,
    summary_detail: null,
    analysis_status: 'none',
    analyzed_at: null,
    analyzed_context: null,
    analysis_moved_at: null,
    ai_disabled: true,
    related: [],
    from: null,
    trash: { trashed_at: r.trashed_at, trashed_by: r.trashed_by },
  };
}
