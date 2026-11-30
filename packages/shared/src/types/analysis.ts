// 기록 상세 'AI 분석' 영역의 버튼 규칙 (docs/spec/screens/07-record-detail.md)
// 화면과 서버(분석 API)가 같은 규칙으로 판단하도록 여기 둔다.
import { ANALYZABLE_RECORD_TYPES, type InformationRecord } from './record';

type AnalysisFields = Pick<
  InformationRecord,
  | 'record_type'
  | 'status'
  | 'original_context'
  | 'summary'
  | 'summary_detail'
  | 'analysis_status'
  | 'analyzed_context'
  | 'analysis_moved_at'
>;

const hasAnalysis = (r: AnalysisFields) =>
  r.analysis_status === 'done' && (!!r.summary || !!r.summary_detail);

/** 'AI 분석하기' 버튼: 분석 대상 형식이고, 분석 내용이 없고, 분석 중이 아니고, 삭제 중이 아닐 때 */
export function canStartAnalysis(r: AnalysisFields): boolean {
  return (
    ANALYZABLE_RECORD_TYPES.includes(r.record_type) &&
    r.status !== 'deleting' &&
    r.analysis_status !== 'analyzing' &&
    !hasAnalysis(r)
  );
}

/** '다시 분석'에 필요한 새로 쓴 메모 글자 수 (공백 제외, 2026-11-28 시안 v3) */
export const REANALYZE_MIN_CHARS = 10;

const squeeze = (s: string | null | undefined) => (s ?? '').replace(/\s/g, '');

/**
 * 마지막 분석 뒤 메모에 새로 쓴 글자 수 (공백 제외, 시안 W-03 newN과 같은 방식).
 * 기준 글(분석 때 메모, 옮겼으면 그 끝에 덧붙인 요약 줄까지)과 지금 메모의 앞뒤 같은 부분을 빼고 남은 가운데 길이
 */
export function newMemoChars(r: AnalysisFields): number {
  const base = squeeze(
    r.analysis_moved_at
      ? memoWithKeyPoints({
          original_context: r.analyzed_context,
          summary_detail: r.summary_detail,
        })
      : r.analyzed_context,
  );
  const now = squeeze(r.original_context);
  let p = 0;
  while (p < base.length && p < now.length && base[p] === now[p]) p++;
  let q = 0;
  while (
    q < base.length - p &&
    q < now.length - p &&
    base[base.length - 1 - q] === now[now.length - 1 - q]
  )
    q++;
  return Math.max(0, now.length - p - q);
}

/** '다시 분석' 버튼 활성: 분석 내용이 있고, 메모에 새로 쓴 글자가 10자 이상일 때만 (무한 호출 방지) */
export function canReanalyze(r: AnalysisFields): boolean {
  return (
    hasAnalysis(r) &&
    r.status !== 'deleting' &&
    r.analysis_status !== 'analyzing' &&
    newMemoChars(r) >= REANALYZE_MIN_CHARS
  );
}

/** '메모에 옮기기' 버튼 활성: 분석 내용이 있고 이 분석을 아직 옮기지 않았을 때 */
export function canMoveAnalysisToMemo(r: AnalysisFields): boolean {
  return hasAnalysis(r) && !r.analysis_moved_at && keyPoints(r).length > 0;
}

/** AI 분석의 핵심 내용 (summary_detail.key_points, 최대 3개) */
export function keyPoints(
  r: Pick<InformationRecord, 'summary_detail'>,
): string[] {
  const kp = r.summary_detail?.key_points;
  if (!Array.isArray(kp)) return [];
  return kp
    .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
    .map((v) => v.trim())
    .slice(0, 3);
}

/** '메모에 옮기기' 뒤의 메모: 지금 메모 끝에 빈 줄 하나를 두고 핵심 내용 3개를 '· '로 덧붙인다 */
export function memoWithKeyPoints(
  r: Pick<InformationRecord, 'original_context' | 'summary_detail'>,
): string {
  const points = keyPoints(r)
    .map((p) => `· ${p}`)
    .join('\n');
  const memo = (r.original_context ?? '').replace(/\s+$/, '');
  return memo ? `${memo}\n\n${points}` : points;
}
