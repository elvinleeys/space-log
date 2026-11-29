import type { GroupColor } from '@space-log/shared';

export { nextGroupColor } from '@space-log/shared';

// 그룹 색 7가지 + 분류 안 된 기록 gray (docs/design/tokens.md 1절, globals.css --color-group-*)
const DOT: Record<GroupColor, string> = {
  blue: 'bg-group-blue-light',
  orange: 'bg-group-orange-light',
  purple: 'bg-group-purple-light',
  pink: 'bg-group-pink-light',
  green: 'bg-group-green-light',
  red: 'bg-group-red-light',
  sky: 'bg-group-sky-light',
  gray: 'bg-group-gray-light',
};

/** 점·이름표에 쓰는 밝은 색 클래스. 모르는 값은 기본 그룹이면 gray, 아니면 blue */
export function groupDotClass(color: string | null, isDefault: boolean) {
  if (color && color in DOT) return DOT[color as GroupColor];
  return isDefault ? DOT.gray : DOT.blue;
}
