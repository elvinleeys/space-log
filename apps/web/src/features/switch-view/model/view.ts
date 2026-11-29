/** 홈 보기 방식 (주소 view, 없으면 쿠키, 첫 방문은 list) */
export type HomeView = 'list' | 'space';
export const VIEW_COOKIE = 'spacelog_view';
/** Space가 열리지 못했을 때 보내는 브라우저 이벤트. 보기 전환이 받아 List로 돌린다 */
export const SPACE_FAILED_EVENT = 'spacelog:space-failed';

/** 주소 값 → 쿠키 값 → list 순서로 보기를 정한다 */
export function parseView(param?: string, cookie?: string): HomeView {
  for (const v of [param, cookie]) if (v === 'list' || v === 'space') return v;
  return 'list';
}
