import type {
  AnalysisStatus,
  RecordStatus,
  RecordType,
  SupportedFileType,
} from '@space-log/shared';

/** 기록 상세 (screens/07-record-detail.md) */
export interface RecordDetail {
  record_id: string;
  record_type: RecordType;
  /** 화면 제목 (describeRecord) */
  title: string;
  /** 종류: 이미지 · 파일 · 링크 · 텍스트 */
  label: string;
  /** 종류 정보: 'PNG · 1.2MB', '텍스트 · 520자', 링크 도메인 */
  kind: string;
  /** AI 연결(MCP)로 저장한 기록 → '· AI로 저장' */
  by_ai: boolean;
  status: RecordStatus;
  error_message: string | null;
  group_id: string;
  created_at: string;
  source_url: string | null;
  /** 화면의 '메모' */
  original_context: string | null;
  /** 메모·하이라이트 본문 ('담은 글') */
  information_content: string | null;
  /** 같은 그룹 기록 식별값, 목록과 같은 최근 넣은 순 (‹ n / n ›) */
  siblings: string[];
  // AI 분석 (packages/shared analysis.ts 버튼 규칙의 재료)
  summary: string | null;
  summary_detail: Record<string, unknown> | null;
  analysis_status: AnalysisStatus;
  analyzed_at: string | null;
  analyzed_context: string | null;
  analysis_moved_at: string | null;
  /** 그룹이 'AI 활용 꺼짐'이면 AI 분석하기·다시 분석을 끈다 (이미 있는 분석은 보여 줌) */
  ai_disabled: boolean;
  /** 함께 볼 만한 기록: 요약본 벡터 유사도 0.8 이상 상위 3개 (F-15) */
  related: RecordBrief[];
  /** 돌아가기 띠: '함께 볼 만한 기록'으로 넘어오기 전 기록 */
  from: RecordBrief | null;
  /** 휴지통 기록이면 채운다 (안내 띠·되살리기, 메모·그룹 고치기 막음, 완전 삭제) */
  trash: { trashed_at: string; trashed_by: string | null } | null;
}

/** 다른 기록을 가리킬 때 쓰는 짧은 정보 */
export interface RecordBrief {
  record_id: string;
  title: string;
  group_id: string;
}

/** 홈 기록 표 한 줄 */
export interface RecordListItem {
  record_id: string;
  record_type: RecordType;
  /** 화면 제목 (displayRecordTitle) */
  title: string;
  /** 제목 아래 종류 정보. 예) 'PNG · 1.2MB', '텍스트 · 90자', 링크 도메인 */
  kind: string;
  /** AI 연결(MCP)로 저장한 기록 → 종류 줄 끝에 '· AI로 저장' */
  by_ai: boolean;
  /** 종류 아이콘을 고를 첫 파일 형식 */
  file_type: SupportedFileType | null;
  status: RecordStatus;
  group_id: string;
  created_at: string;
}

/** 휴지통 한 줄 (List 휴지통 표 · Space 휴지통 창) */
export interface TrashItem {
  record_id: string;
  record_type: RecordType;
  title: string;
  /** 종류 이름: 이미지 · 파일 · 링크 · 텍스트 */
  label: string;
  file_type: SupportedFileType | null;
  /** 휴지통에 넣은 시각 (남은 기간 계산) */
  trashed_at: string;
  /** 'user' 또는 AI 앱 이름 */
  trashed_by: string | null;
  /** 원래 그룹 (없어졌으면 '분류 안 된 기록' id와 group_lost) */
  group_id: string;
  /** 원래 그룹이 지워짐 → 화면 '없어진 그룹', 되살리면 '분류 안 된 기록' */
  group_lost: boolean;
}
