/** 목록 창·기록 표에서 쓰는 그룹 요약 */
export interface GroupSummary {
  group_id: string;
  name: string;
  color: string | null;
  /** Space 행성 모양 (basic·ring·nebula·earth·probe). 모르는 값은 기본 행성으로 그린다 */
  shape: string;
  is_default: boolean;
  /** 'AI 활용 꺼짐' (챗봇이 읽지 않을 그룹) */
  ai_search_excluded: boolean;
  /** 지금 기간 안의 기록 수 */
  count: number;
  /** 기간·검색과 상관없는 전체 기록 수 (합치기·삭제 안내) */
  total: number;
  /** 지금 기간 안에서 마지막으로 넣은 시각 (Space 깊이 순서) */
  last_at: string | null;
}
