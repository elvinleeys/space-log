import 'server-only';
import {
  ANALYZABLE_RECORD_TYPES,
  canReanalyze,
  newMemoChars,
  REANALYZE_MIN_CHARS,
  type ApiErrorCode,
  type InformationRecord,
} from '@space-log/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requestAnalysis } from './worker';

/** 분석 판단에 필요한 칸 (기록과 그 그룹의 'AI 활용 꺼짐') */
export const ANALYSIS_COLS =
  'record_id, record_type, status, original_context, summary, summary_detail, analysis_status, analyzed_context, analysis_moved_at, record_group!information_record_group_id_owner_id_fkey(ai_search_excluded)';

export type AnalysisRow = Pick<
  InformationRecord,
  | 'record_id'
  | 'record_type'
  | 'status'
  | 'original_context'
  | 'summary'
  | 'summary_detail'
  | 'analysis_status'
  | 'analyzed_context'
  | 'analysis_moved_at'
> & { record_group: { ai_search_excluded: boolean } | null };

export const AI_OFF_MESSAGE =
  'AI를 활용한 기록 수집이 꺼져 있는 그룹이에요. 챗봇 설정에서 켤 수 있어요.';

/**
 * 'AI 분석하기'·다시 분석·챗봇 '이 기록 분석해줘'가 같이 쓰는 시작 규칙 (screens/07·08).
 * 분석할 수 있으면 analysis_status를 analyzing으로 바꾸고 응답 뒤(after) 가공 서버를 부른다. 끝나면 가공 서버가 done 또는 failed로 바꾼다
 */
export async function startAnalysis(
  supabase: SupabaseClient,
  r: AnalysisRow,
): Promise<{ ok: true } | { ok: false; code: ApiErrorCode; message: string }> {
  if (!ANALYZABLE_RECORD_TYPES.includes(r.record_type))
    return {
      ok: false,
      code: 'ANALYSIS_NOT_SUPPORTED',
      message: '메모·하이라이트는 AI 분석을 하지 않아요',
    };
  if (r.record_group?.ai_search_excluded)
    return { ok: false, code: 'AI_DISABLED_GROUP', message: AI_OFF_MESSAGE };
  if (r.analysis_status === 'analyzing')
    return {
      ok: false,
      code: 'ANALYSIS_IN_PROGRESS',
      message: '지금 분석하고 있어요',
    };
  // 분석이 있으면 다시 분석: 메모에 새로 쓴 글자가 10자 이상일 때만 (무한 호출 방지)
  if (r.analysis_status === 'done' && !canReanalyze(r)) {
    const n = newMemoChars(r);
    return {
      ok: false,
      code: 'ANALYSIS_UNCHANGED',
      message: `메모에 ${REANALYZE_MIN_CHARS}자 이상 새로 쓰면 다시 분석할 수 있어요${n ? ` (지금 ${n}자)` : ''}`,
    };
  }

  // 분석 중이 아닐 때만 analyzing으로 바꾼다 (두 번 눌러도 요청은 한 번)
  const { data: started, error } = await supabase
    .from('information_record')
    .update({ analysis_status: 'analyzing' })
    .eq('record_id', r.record_id)
    .neq('analysis_status', 'analyzing')
    .neq('status', 'deleting')
    .select('record_id')
    .maybeSingle<{ record_id: string }>();
  if (error) {
    console.error('[startAnalysis] 분석 상태 저장 실패:', error);
    return {
      ok: false,
      code: 'INTERNAL_ERROR',
      message: '분석을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.',
    };
  }
  if (!started)
    return {
      ok: false,
      code: 'ANALYSIS_IN_PROGRESS',
      message: '지금 분석하고 있어요',
    };
  requestAnalysis(r.record_id);
  return { ok: true };
}
