import {
  displayRecordTitle,
  type RecordFile,
  type RecordType,
} from '@space-log/shared';

type FileInfo = Pick<
  RecordFile,
  'position' | 'original_name' | 'file_type' | 'file_size'
>;

const IMAGE_TYPES: FileInfo['file_type'][] = ['png', 'jpg', 'jpeg', 'svg'];

/** 파일 크기 표기 (시안: 1.2MB, 820KB) */
export const sizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, '')}MB`
    : `${Math.max(1, Math.round(bytes / 1024))}KB`;

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/**
 * 기록의 제목·종류·종류 정보 (시안 spacelog-data.js KIND·meta).
 * label: 이미지 · 파일 · 링크 · 텍스트. kind: 'PNG · 1.2MB', '텍스트 · 520자', 링크는 도메인
 */
export function describeRecord(row: {
  record_type: RecordType;
  title: string | null;
  source_url: string | null;
  information_content: string | null;
  files: FileInfo[];
}): {
  title: string;
  label: string;
  kind: string;
  firstFileType: FileInfo['file_type'] | null;
} {
  const files = [...row.files].sort((a, b) => a.position - b.position);
  const first = files[0];
  const text = row.information_content?.trim() ?? '';

  // 제목이 비면: 파일은 첫 파일 이름, 링크는 주소, 메모는 첫 줄
  const title =
    displayRecordTitle(row.title, files) ||
    row.source_url ||
    text.split('\n')[0] ||
    '제목 없음';

  let label: string;
  let kind: string;
  if (first) {
    label =
      row.record_type === 'capture' || IMAGE_TYPES.includes(first.file_type)
        ? '이미지'
        : '파일';
    const more = files.length > 1 ? ` 외 ${files.length - 1}개` : '';
    const size = files.reduce((s, f) => s + f.file_size, 0);
    kind = `${first.file_type.toUpperCase()}${more} · ${sizeLabel(size)}`;
  } else if (row.record_type === 'url' || row.record_type === 'video') {
    label = '링크';
    kind = row.source_url ? domainOf(row.source_url) : '링크';
  } else if (row.record_type === 'capture') {
    label = '이미지';
    kind = '캡처';
  } else if (row.record_type === 'chat') {
    // 챗봇 '기록으로 저장': 본문 없이 답이 AI 분석 칸에 있다
    label = '텍스트';
    kind = '우주먼지 답변';
  } else {
    label = '텍스트';
    kind = `텍스트 · ${text.length.toLocaleString('ko-KR')}자`;
  }
  return { title, label, kind, firstFileType: first?.file_type ?? null };
}
