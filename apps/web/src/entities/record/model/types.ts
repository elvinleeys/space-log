import type {
  RecordStatus,
  RecordType,
  SupportedFileType,
} from '@space-log/shared';

/** 홈 기록 표 한 줄 */
export interface RecordListItem {
  record_id: string;
  record_type: RecordType;
  /** 화면 제목 (displayRecordTitle) */
  title: string;
  /** 제목 아래 종류 표기. 예) 'PDF', '메모 · 90자' */
  kind: string;
  /** 종류 아이콘을 고를 첫 파일 형식 */
  file_type: SupportedFileType | null;
  status: RecordStatus;
  group_id: string;
  created_at: string;
}
