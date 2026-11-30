// 기록 생성 API(POST /api/records)의 요청·응답 약속과 입력 검사.
// 웹 서버가 이 검사로 요청을 거르고, 데스크톱·웹 클라이언트도 보내기 전에 같은 검사를 쓸 수 있다.
import {
  CAPTURE_FILE_TYPES,
  COLLECTABLE_RECORD_TYPES,
  COLLECTED_FROM,
  CONTENT_RECORD_TYPES,
  FILE_RECORD_TYPES,
  MAX_FILE_SIZE,
  MAX_FILES_PER_RECORD,
  MAX_RECORD_TOTAL_SIZE,
  SUPPORTED_FILE_TYPES,
  type CollectedFrom,
  type InformationRecord,
  type RecordFile,
  type RecordType,
  type SupportedFileType,
} from '../types/record';

export interface CreateRecordFileInput {
  name: string;
  size: number;
}

export interface CreateRecordRequest {
  record_type: RecordType;
  collected_from: CollectedFrom;
  /** 비우면 첫 파일 이름(확장자 제외), 메모 첫 줄, 주소 순으로 채운다 */
  title?: string;
  /** 메모·하이라이트 본문 전용. 다른 형식에 보내면 INVALID_INPUT */
  information_content?: string;
  source_url?: string;
  /** 화면의 '메모'. 모든 형식에 적을 수 있다 */
  original_context?: string;
  /** 비우면 '분류 안 된 기록' */
  group_id?: string;
  /** file·capture일 때만. 1~10개, 넣은 순서가 화면 번호가 된다 */
  files?: CreateRecordFileInput[];
  /** 영상 링크의 자막 (수집앱이 받아 보낸다). 저장하지 않고 가공 서버에 넘겨 벡터를 만드는 데만 쓴다 */
  transcript?: string;
}

/** 자막이 이보다 길면 앞부분만 쓴다 (긴 영상 때문에 저장이 거절되지 않게) */
export const TRANSCRIPT_MAX = 200_000;

export interface RecordFileUpload {
  file_id: string;
  position: number;
  path: string;
  token: string;
  /** 이 주소로 파일을 PUT하면 된다. 일정 시간 뒤 만료 */
  signedUrl: string;
  /** 업로드할 때 보낼 Content-Type (버킷이 이 형식만 받는다) */
  contentType: string;
}

export interface CreateRecordResponse {
  record: InformationRecord;
  /** 파일 없는 기록이면 빈 배열 */
  files: RecordFile[];
  /** files와 같은 순서. 파일 없는 기록이면 빈 배열 */
  uploads: RecordFileUpload[];
}

export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'UNAUTHORIZED'
  | 'GROUP_NOT_FOUND'
  | 'TOO_MANY_FILES'
  | 'FILE_TOO_LARGE'
  | 'RECORD_TOO_LARGE'
  | 'UNSUPPORTED_FILE_TYPE'
  | 'RECORD_NOT_FOUND'
  | 'UPLOAD_INCOMPLETE'
  | 'GROUP_NAME_TAKEN'
  | 'ANALYSIS_NOT_SUPPORTED'
  | 'ANALYSIS_IN_PROGRESS'
  | 'ANALYSIS_UNCHANGED'
  | 'ANALYSIS_ALREADY_MOVED'
  | 'AI_DISABLED_GROUP'
  | 'RECORD_NOT_READY'
  | 'NOT_IN_DEFAULT_GROUP'
  | 'CHAT_ALREADY_SAVED'
  | 'INTERNAL_ERROR';

/** GET /api/records/{id} 응답. 저장 뒤 처리 상태와 추천 그룹 확인용 */
export interface RecordStatusResponse {
  record: Pick<
    InformationRecord,
    'record_id' | 'status' | 'error_message' | 'suggested_group_id'
  >;
}

/** POST /api/records/{id}/recommendation 응답: 기존 그룹 중 추천한 그룹 (없으면 null). 그룹은 옮기지 않는다 */
export interface RecommendGroupResponse {
  group_id: string | null;
}

export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string };
}

export const API_ERROR_STATUS: Record<ApiErrorCode, number> = {
  INVALID_INPUT: 400,
  UNAUTHORIZED: 401,
  GROUP_NOT_FOUND: 404,
  TOO_MANY_FILES: 400,
  FILE_TOO_LARGE: 413,
  RECORD_TOO_LARGE: 413,
  UNSUPPORTED_FILE_TYPE: 415,
  RECORD_NOT_FOUND: 404,
  // 업로드 완료 알림을 받았는데 Storage에 아직 없는 파일이 있다
  UPLOAD_INCOMPLETE: 409,
  // 같은 이름의 그룹이 이미 있다
  GROUP_NAME_TAKEN: 409,
  // AI 분석 (POST /api/records/{id}/analysis). 메모·하이라이트·챗봇 기록은 분석하지 않는다
  ANALYSIS_NOT_SUPPORTED: 400,
  ANALYSIS_IN_PROGRESS: 409,
  // 다시 분석: 메모에 새로 쓴 글자가 10자 미만
  ANALYSIS_UNCHANGED: 409,
  // 메모에 옮기기: 이 분석은 이미 옮겼거나 분석이 없다
  ANALYSIS_ALREADY_MOVED: 409,
  // 'AI 활용 꺼짐' 그룹의 기록 (분석·기록 상세 AI 추천)
  AI_DISABLED_GROUP: 403,
  // 기록 상세 'AI 추천': 자동 가공(글자 추출)이 아직 끝나지 않음 (2026-11-30 결정: 가공 전에는 추천하지 않음)
  RECORD_NOT_READY: 409,
  // 기록 상세 'AI 추천': '분류 안 된 기록'에 있는 기록만 추천한다
  NOT_IN_DEFAULT_GROUP: 409,
  // 챗봇 '기록으로 저장': 이 답은 이미 기록으로 저장했다
  CHAT_ALREADY_SAVED: 409,
  INTERNAL_ERROR: 500,
};

export type ValidationResult =
  | { ok: true; value: CreateRecordRequest; fileTypes: SupportedFileType[] }
  | { ok: false; code: ApiErrorCode; message: string };

const fail = (code: ApiErrorCode, message: string): ValidationResult => ({
  ok: false,
  code,
  message,
});

const optionalText = (v: unknown): string | undefined => {
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t === '' ? undefined : t;
};

/** http·https 주소인지 (출처 링크 검사) */
export const isHttpUrl = (v: string): boolean => {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MB = 1024 * 1024;

/** 파일 이름에서 소문자 확장자를 꺼낸다. 없으면 '' */
export const fileExtension = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot <= 0 ? '' : name.slice(dot + 1).toLowerCase();
};

/** 파일 이름에서 확장자를 뺀다 */
export const fileBaseName = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot <= 0 ? name : name.slice(0, dot);
};

export function validateCreateRecordRequest(input: unknown): ValidationResult {
  if (typeof input !== 'object' || input === null)
    return fail('INVALID_INPUT', '요청 본문이 비어 있어요');
  const body = input as Record<string, unknown>;

  const recordType = body.record_type;
  if (!COLLECTABLE_RECORD_TYPES.includes(recordType as RecordType)) {
    return fail(
      'INVALID_INPUT',
      `record_type은 ${COLLECTABLE_RECORD_TYPES.join(', ')} 중 하나여야 해요`,
    );
  }
  const collectedFrom = body.collected_from;
  if (!COLLECTED_FROM.includes(collectedFrom as CollectedFrom)) {
    return fail(
      'INVALID_INPUT',
      `collected_from은 ${COLLECTED_FROM.join(', ')} 중 하나여야 해요`,
    );
  }

  const value: CreateRecordRequest = {
    record_type: recordType as RecordType,
    collected_from: collectedFrom as CollectedFrom,
    title: optionalText(body.title),
    information_content: optionalText(body.information_content),
    source_url: optionalText(body.source_url),
    original_context: optionalText(body.original_context),
    group_id: optionalText(body.group_id),
  };
  // 자막은 영상 링크에서만 받는다. 다른 형식에 오면 버린다 (자막 때문에 저장이 막히지 않게)
  const transcript =
    recordType === 'video' ? optionalText(body.transcript) : undefined;
  if (transcript) value.transcript = transcript.slice(0, TRANSCRIPT_MAX);

  if (value.group_id && !UUID.test(value.group_id))
    return fail('GROUP_NOT_FOUND', '그룹을 찾을 수 없어요');
  if (value.source_url && !isHttpUrl(value.source_url)) {
    return fail('INVALID_INPUT', '출처 주소는 http 또는 https 주소여야 해요');
  }
  // 본문은 메모·하이라이트에만. 나머지 형식의 메모는 original_context로 받는다
  if (
    value.information_content &&
    !CONTENT_RECORD_TYPES.includes(value.record_type)
  ) {
    return fail(
      'INVALID_INPUT',
      '메모는 original_context로 보내 주세요 (information_content는 메모·하이라이트 본문 전용)',
    );
  }

  switch (value.record_type) {
    case 'memo':
    case 'highlight':
      if (!value.information_content)
        return fail('INVALID_INPUT', '저장할 글이 비어 있어요');
      break;
    case 'url':
    case 'video':
      if (!value.source_url)
        return fail('INVALID_INPUT', '주소(source_url)가 필요해요');
      break;
  }

  if (!FILE_RECORD_TYPES.includes(value.record_type)) {
    if (body.files !== undefined)
      return fail(
        'INVALID_INPUT',
        '파일은 file·capture 기록에만 보낼 수 있어요',
      );
    return { ok: true, value, fileTypes: [] };
  }

  const files = body.files;
  if (!Array.isArray(files) || files.length === 0) {
    return fail(
      'INVALID_INPUT',
      '파일 정보(files: [{ name, size }])가 필요해요',
    );
  }
  if (files.length > MAX_FILES_PER_RECORD) {
    return fail(
      'TOO_MANY_FILES',
      `파일은 한 번에 ${MAX_FILES_PER_RECORD}개까지 넣을 수 있어요`,
    );
  }

  const allowed: readonly string[] =
    value.record_type === 'capture'
      ? CAPTURE_FILE_TYPES
      : Object.keys(SUPPORTED_FILE_TYPES);
  const cleaned: CreateRecordFileInput[] = [];
  const fileTypes: SupportedFileType[] = [];
  let total = 0;

  for (const f of files as { name?: unknown; size?: unknown }[]) {
    if (
      typeof f !== 'object' ||
      f === null ||
      typeof f.name !== 'string' ||
      f.name.trim() === ''
    ) {
      return fail('INVALID_INPUT', '파일마다 이름(name)이 필요해요');
    }
    const name = f.name.trim();
    if (
      typeof f.size !== 'number' ||
      !Number.isInteger(f.size) ||
      f.size <= 0
    ) {
      return fail(
        'INVALID_INPUT',
        `${name}: 크기(size)는 1 이상의 정수여야 해요`,
      );
    }
    if (f.size > MAX_FILE_SIZE)
      return fail('FILE_TOO_LARGE', `${name}: 파일은 10MB까지 올릴 수 있어요`);
    const ext = fileExtension(name);
    if (!allowed.includes(ext)) {
      return fail(
        'UNSUPPORTED_FILE_TYPE',
        `${name}: 지원하는 형식은 ${allowed.join(', ')}예요`,
      );
    }
    total += f.size;
    cleaned.push({ name, size: f.size });
    fileTypes.push(ext as SupportedFileType);
  }

  if (total > MAX_RECORD_TOTAL_SIZE) {
    return fail(
      'RECORD_TOO_LARGE',
      `파일 합계는 ${MAX_RECORD_TOTAL_SIZE / MB}MB까지 올릴 수 있어요`,
    );
  }

  value.files = cleaned;
  return { ok: true, value, fileTypes };
}

const TITLE_MAX = 100; // shortcut: 자동 제목 길이 100자는 임의값, 화면 확정 시 조정

/**
 * DB에 저장할 제목. 비워 보내면 메모·하이라이트는 첫 줄, 링크는 주소로 채운다.
 * 파일 기록은 빈 제목을 저장하지 않는다: 저장하면 파일 이름이 '제목1, 제목2'로 바뀌기 때문.
 * 파일 기록의 화면 제목은 displayRecordTitle로 첫 파일 이름을 보여 준다.
 */
export function defaultTitle(req: CreateRecordRequest): string | undefined {
  if (req.title) return req.title;
  if (req.files?.length) return undefined;
  if (req.information_content)
    return req.information_content.split(/\r?\n/)[0].trim().slice(0, TITLE_MAX);
  return req.source_url;
}
