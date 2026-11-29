import {
  fileExtension,
  MAX_FILE_SIZE,
  MAX_FILES_PER_RECORD,
  MAX_RECORD_TOTAL_SIZE,
  SUPPORTED_FILE_TYPES,
  type CreateRecordRequest,
} from '@space-log/shared';

type FileLike = { name: string; size: number };

/** 넣을 내용 한 줄: 파일, 붙여넣거나 끌어다 놓은 링크·글 (시안 F-17 ④) */
export type Item<F extends FileLike = FileLike> =
  | { kind: 'file'; file: F }
  | { kind: 'link'; url: string }
  | { kind: 'text'; text: string };

export interface Draft<F extends FileLike = FileLike> {
  title: string;
  memo: string;
  items: Item<F>[];
  /** 비우면 '분류 안 된 기록' */
  groupId: string;
}

// 가공 서버(apps/worker/processors/video.py)가 자막을 가져올 수 있는 곳만 영상 링크로 본다 (데스크톱 classifyUrl과 같은 규칙)
const VIDEO_HOSTS = ['youtube.com', 'youtu.be'];
const URL_IN_TEXT = /https?:\/\/\S+/g;

/** 주소 하나면 url·video, 아니면 null */
export function classifyLink(
  text: string,
): { kind: 'url' | 'video'; url: string; host: string } | null {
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
  return { kind: video ? 'video' : 'url', url: url.href, host };
}

/** 붙여넣거나 끌어다 놓은 글을 링크 항목과 나머지 글 항목으로 나눈다 */
export function splitText(text: string): Item[] {
  const links = (text.match(URL_IN_TEXT) ?? []).filter((u) => classifyLink(u));
  const rest = text.replace(URL_IN_TEXT, (u) => (links.includes(u) ? '' : u));
  const items: Item[] = links.map((url) => ({ kind: 'link', url }));
  if (rest.trim()) items.push({ kind: 'text', text: rest.trim() });
  return items;
}

/** 넣을 수 없는 파일이면 이유, 넣을 수 있으면 null. 큰 이미지는 창에 담을 때 이미 줄였으므로 여기서는 크기만 본다 */
export function fileProblem(file: FileLike) {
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
 * 항목마다 넣을 수 없는 이유 (없으면 null).
 * shortcut: 기록 하나는 한 종류만 저장한다(파일 여러 개는 가능). 파일·링크·글을 섞거나 링크·글이 2개 이상이면 막는다, 묶어 넣기는 DB를 바꿀 때 푼다
 */
export function itemProblems(items: Item[]): (string | null)[] {
  const hasFile = items.some((i) => i.kind === 'file');
  const others = items.filter((i) => i.kind !== 'file').length;
  return items.map((i) => {
    if (i.kind === 'file') return fileProblem(i.file);
    if (hasFile) return '파일과 따로 넣어 주세요';
    if (others > 1) return '링크·글은 하나씩 넣어 주세요';
    return null;
  });
}

/**
 * 창에 넣은 내용 → 기록 생성 요청. 넣을 게 없거나 막힌 항목이 있으면 null (넣기 버튼을 막는다).
 * 파일 → file, 링크 하나 → url·video, 글 하나 → memo(본문은 그 글), 항목 없이 메모만 → memo. 메모 칸은 그 밖에는 original_context
 */
export function buildRequest(draft: Draft): CreateRecordRequest | null {
  const title = draft.title.trim() || undefined;
  const memo = draft.memo.trim() || undefined;
  const group_id = draft.groupId || undefined;
  const base = { collected_from: 'web' as const, title, group_id };
  const { items } = draft;

  if (itemProblems(items).some(Boolean)) return null;
  const files = items.flatMap((i) => (i.kind === 'file' ? [i.file] : []));
  if (files.length) {
    if (filesProblem(files)) return null;
    return {
      ...base,
      record_type: 'file',
      original_context: memo,
      files: files.map(({ name, size }) => ({ name, size })),
    };
  }
  const [only] = items;
  if (only?.kind === 'link') {
    const link = classifyLink(only.url);
    if (!link) return null;
    return {
      ...base,
      record_type: link.kind,
      source_url: link.url,
      original_context: memo,
    };
  }
  if (only?.kind === 'text')
    return {
      ...base,
      record_type: 'memo',
      information_content: only.text,
      original_context: memo,
    };
  if (!memo) return null;
  return { ...base, record_type: 'memo', information_content: memo };
}
