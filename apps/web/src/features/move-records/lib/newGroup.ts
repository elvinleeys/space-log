// '새 그룹으로 옮기기'로 만드는 그룹 (screens/06-record-list.md 체크와 일괄 동작)

const PATTERN = /^새 그룹 (\d+)$/;

/** 다음 새 그룹 이름: 이미 있는 '새 그룹 N' 중 가장 큰 번호 + 1 (없으면 1) */
export function nextNewGroupName(existing: string[]): string {
  const max = existing.reduce((m, name) => {
    const n = Number(PATTERN.exec(name.trim())?.[1] ?? 0);
    return Math.max(m, n);
  }, 0);
  return `새 그룹 ${max + 1}`;
}

// shortcut: 그룹 색 저장 형식이 정해지지 않아(docs/database.md [확인 필요]) 색 이름을 돌려가며 쓴다, 새 그룹 만들기(B7)에서 고르게 바꾼다
const COLORS = ['blue', 'orange', 'purple', 'pink', 'green', 'cyan'];

/** 새 그룹 색: 기본 그룹을 뺀 그룹 수로 돌려 가며 고른다 */
export const nextGroupColor = (groupCount: number) =>
  COLORS[groupCount % COLORS.length];
