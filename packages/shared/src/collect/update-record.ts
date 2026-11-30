// PATCH /api/records/{id} 요청 약속과 검사. 기록 상세의 메모 자동 저장·링크 추가하기 (screens/07-record-detail.md)
import type { ApiErrorCode } from './create-record';
import { isHttpUrl } from './create-record';
import type { InformationRecord } from '../types/record';

/** 메모 최대 글자 수. shortcut: 명세에 정한 값이 없어(화면정의서 F-12 미정) 넉넉히 둔다, 정해지면 바꾼다 */
export const MEMO_MAX = 10000;

/** 보낸 칸만 고친다. 빈 글자·null은 지우기 */
export interface UpdateRecordRequest {
  /** 화면의 '메모' */
  original_context?: string | null;
  /** 출처 링크 (http·https) */
  source_url?: string | null;
  /** '메모에 옮기기': 서버가 AI 분석 요약 3개를 메모 끝에 덧붙이고 옮긴 시각을 남긴다. 다른 칸과 같이 보낼 수 없다 */
  move_analysis?: true;
}

type UpdateRecordValue = {
  original_context?: string | null;
  source_url?: string | null;
  move_analysis?: true;
};

export type UpdateRecordValidation =
  | { ok: true; value: UpdateRecordValue }
  | { ok: false; code: ApiErrorCode; message: string };

const text = (v: unknown): string | null | undefined =>
  v === undefined
    ? undefined
    : v === null
      ? null
      : typeof v === 'string'
        ? v
        : undefined;

export function validateUpdateRecordRequest(
  input: unknown,
): UpdateRecordValidation {
  const fail = (message: string): UpdateRecordValidation => ({
    ok: false,
    code: 'INVALID_INPUT',
    message,
  });
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return fail('요청 본문이 올바르지 않아요');
  const body = input as Record<string, unknown>;
  const value: UpdateRecordValue = {};

  if ('original_context' in body) {
    const memo = text(body.original_context);
    if (memo === undefined) return fail('메모는 글자로 보내 주세요');
    if (memo !== null && memo.length > MEMO_MAX)
      return fail(
        `메모는 ${MEMO_MAX.toLocaleString('ko-KR')}자까지 쓸 수 있어요`,
      );
    // 메모는 쓴 그대로 둔다 (줄바꿈·앞 공백 유지). 공백뿐이면 비운다
    value.original_context = memo && memo.trim() ? memo : null;
  }
  if ('source_url' in body) {
    const url = text(body.source_url);
    if (url === undefined) return fail('링크는 글자로 보내 주세요');
    const t = url?.trim() ?? '';
    if (t && !isHttpUrl(t))
      return fail('http나 https로 시작하는 주소를 넣어 주세요');
    value.source_url = t || null;
  }
  if ('move_analysis' in body) {
    if (body.move_analysis !== true)
      return fail('move_analysis는 true만 보낼 수 있어요');
    if (Object.keys(value).length)
      return fail('메모에 옮기기는 다른 칸과 따로 보내 주세요');
    value.move_analysis = true;
  }
  if (!Object.keys(value).length) return fail('고칠 내용이 없어요');
  return { ok: true, value };
}

/** PATCH /api/records/{id} 응답: 저장된 값 */
export interface UpdateRecordResponse {
  record: Pick<
    InformationRecord,
    'record_id' | 'original_context' | 'source_url' | 'analysis_moved_at'
  >;
}
