import {
  fileExtension,
  MAX_FILE_SIZE,
  MAX_FILES_PER_RECORD,
  MAX_RECORD_TOTAL_SIZE,
  SUPPORTED_FILE_TYPES,
  type CreateRecordRequest,
} from '@space-log/shared';

export interface Draft {
  title: string;
  memo: string;
  files: { name: string; size: number }[];
  /** 비우면 '분류 안 된 기록' */
  groupId: string;
}

// 가공 서버(apps/worker/processors/video.py)가 자막을 가져올 수 있는 곳만 영상 링크로 본다 (데스크톱 classifyUrl과 같은 규칙)
const VIDEO_HOSTS = ['youtube.com', 'youtu.be'];

/** 메모 칸 글이 주소 하나뿐이면 url·video, 아니면 null */
export function classifyLink(
  text: string,
): { kind: 'url' | 'video'; url: string } | null {
  const value = text.trim();
  if (!value || /\s/.test(value)) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^(www|m)\./, '');
  const video = VIDEO_HOSTS.some((v) => host === v || host.endsWith(`.${v}`));
  return { kind: video ? 'video' : 'url', url: url.href };
}

/** 넣을 수 없는 파일이면 이유, 넣을 수 있으면 null. 큰 이미지는 창에 담을 때 이미 줄였으므로 여기서는 크기만 본다 */
export function fileProblem(file: { name: string; size: number }) {
  if (!(fileExtension(file.name) in SUPPORTED_FILE_TYPES))
    return '지원하지 않는 형식이에요';
  if (file.size === 0) return '빈 파일이에요';
  if (file.size > MAX_FILE_SIZE) return '10MB를 넘어요';
  return null;
}

/** 파일 목록 전체의 문제 (개수·합계). 없으면 null */
export function filesProblem(files: { size: number }[]) {
  if (files.length > MAX_FILES_PER_RECORD)
    return `파일은 ${MAX_FILES_PER_RECORD}개까지 넣을 수 있어요`;
  if (files.reduce((s, f) => s + f.size, 0) > MAX_RECORD_TOTAL_SIZE)
    return '파일 합계는 50MB까지예요';
  return null;
}

/**
 * 창에 넣은 내용 → 기록 생성 요청. 넣을 게 없거나 문제가 있는 파일이 있으면 null (넣기 버튼을 막는다).
 * 파일이 있으면 file(메모는 original_context), 없으면 메모 칸이 주소 하나면 url·video, 그 밖은 memo
 */
export function buildRequest(draft: Draft): CreateRecordRequest | null {
  const title = draft.title.trim() || undefined;
  const memo = draft.memo.trim();
  const group_id = draft.groupId || undefined;
  const base = { collected_from: 'web' as const, title, group_id };

  if (draft.files.length) {
    if (draft.files.some((f) => fileProblem(f)) || filesProblem(draft.files))
      return null;
    return {
      ...base,
      record_type: 'file',
      original_context: memo || undefined,
      files: draft.files.map(({ name, size }) => ({ name, size })),
    };
  }
  if (!memo) return null;
  const link = classifyLink(memo);
  if (link) return { ...base, record_type: link.kind, source_url: link.url };
  return { ...base, record_type: 'memo', information_content: memo };
}
