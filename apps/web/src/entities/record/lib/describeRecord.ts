import {
  displayRecordTitle,
  type RecordFile,
  type RecordType,
} from '@space-log/shared';

type FileInfo = Pick<RecordFile, 'position' | 'original_name' | 'file_type'>;

const TYPE_LABEL: Record<RecordType, string> = {
  memo: '메모',
  highlight: '하이라이트',
  url: '링크',
  video: '영상',
  file: '파일',
  capture: '캡처',
  chat: '챗봇 답변',
};

/** 기록 표의 제목과 종류 표기 (시안: 제목 아래 'CSV · 30행', '텍스트 · 90자' 자리) */
export function describeRecord(row: {
  record_type: RecordType;
  title: string | null;
  source_url: string | null;
  information_content: string | null;
  files: FileInfo[];
}): {
  title: string;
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

  let kind = TYPE_LABEL[row.record_type];
  if (first) {
    kind = first.file_type.toUpperCase();
    if (files.length > 1) kind += ` 외 ${files.length - 1}개`;
  } else if (text) {
    kind += ` · ${text.length.toLocaleString('ko-KR')}자`;
  }
  return { title, kind, firstFileType: first?.file_type ?? null };
}
