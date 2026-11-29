/** 목록 창·기록 표에서 쓰는 그룹 요약 */
export interface GroupSummary {
  group_id: string;
  name: string;
  color: string | null;
  is_default: boolean;
  /** 지금 기간 안의 기록 수 */
  count: number;
}
