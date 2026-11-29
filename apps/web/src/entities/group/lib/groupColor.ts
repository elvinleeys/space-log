// 그룹 색 7가지 (globals.css --color-group-*). record_group.color에 담는 값은 아직 정해지지 않았다 (docs/database.md [확인 필요: 지정 방식])
// shortcut: 색 이름(blue…)만 알아보고 나머지는 기본 그룹이면 slate, 아니면 blue로 보인다, 그룹 만들기(B7)에서 저장 형식을 정하면 맞춘다
const DOT = {
  blue: 'bg-group-blue-light',
  orange: 'bg-group-orange-light',
  purple: 'bg-group-purple-light',
  pink: 'bg-group-pink-light',
  green: 'bg-group-green-light',
  cyan: 'bg-group-cyan-light',
  slate: 'bg-group-slate-light',
} as const;

type GroupColor = keyof typeof DOT;

/** 점·이름표에 쓰는 밝은 색 클래스 */
export function groupDotClass(color: string | null, isDefault: boolean) {
  if (color && color in DOT) return DOT[color as GroupColor];
  return isDefault ? DOT.slate : DOT.blue;
}

// shortcut: 그룹 색 저장 형식이 정해지지 않아(docs/database.md [확인 필요]) 색 이름을 돌려가며 쓴다, 새 그룹 만들기(B7)에서 고르게 바꾼다
const COLORS = ['blue', 'orange', 'purple', 'pink', 'green', 'cyan'];

/** 새 그룹 색: 기본 그룹을 뺀 그룹 수로 돌려 가며 고른다 */
export const nextGroupColor = (groupCount: number) =>
  COLORS[groupCount % COLORS.length];
