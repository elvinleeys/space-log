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

// 그룹 창 포인트 색 (시안 W02: 이름표 글자·체크박스·이름 입력 테두리는 밝은 색, 기록 아이콘 칸은 밝은 색 28% + #1d1d1f)
const ACCENT: Record<
  GroupColor,
  { text: string; bg: string; border: string; tile: string; ring: string }
> = {
  blue: {
    text: 'text-group-blue-light',
    ring: 'ring-group-blue-light',
    bg: 'bg-group-blue-light',
    border: 'border-group-blue-light',
    tile: 'bg-[color-mix(in_srgb,var(--color-group-blue-light)_28%,#1d1d1f)]',
  },
  orange: {
    text: 'text-group-orange-light',
    ring: 'ring-group-orange-light',
    bg: 'bg-group-orange-light',
    border: 'border-group-orange-light',
    tile: 'bg-[color-mix(in_srgb,var(--color-group-orange-light)_28%,#1d1d1f)]',
  },
  purple: {
    text: 'text-group-purple-light',
    ring: 'ring-group-purple-light',
    bg: 'bg-group-purple-light',
    border: 'border-group-purple-light',
    tile: 'bg-[color-mix(in_srgb,var(--color-group-purple-light)_28%,#1d1d1f)]',
  },
  pink: {
    text: 'text-group-pink-light',
    ring: 'ring-group-pink-light',
    bg: 'bg-group-pink-light',
    border: 'border-group-pink-light',
    tile: 'bg-[color-mix(in_srgb,var(--color-group-pink-light)_28%,#1d1d1f)]',
  },
  green: {
    text: 'text-group-green-light',
    ring: 'ring-group-green-light',
    bg: 'bg-group-green-light',
    border: 'border-group-green-light',
    tile: 'bg-[color-mix(in_srgb,var(--color-group-green-light)_28%,#1d1d1f)]',
  },
  red: {
    text: 'text-group-red-light',
    ring: 'ring-group-red-light',
    bg: 'bg-group-red-light',
    border: 'border-group-red-light',
    tile: 'bg-[color-mix(in_srgb,var(--color-group-red-light)_28%,#1d1d1f)]',
  },
  sky: {
    text: 'text-group-sky-light',
    ring: 'ring-group-sky-light',
    bg: 'bg-group-sky-light',
    border: 'border-group-sky-light',
    tile: 'bg-[color-mix(in_srgb,var(--color-group-sky-light)_28%,#1d1d1f)]',
  },
  gray: {
    text: 'text-group-gray-light',
    ring: 'ring-group-gray-light',
    bg: 'bg-group-gray-light',
    border: 'border-group-gray-light',
    tile: 'bg-[color-mix(in_srgb,var(--color-group-gray-light)_28%,#1d1d1f)]',
  },
};

/** 그룹 포인트 색 클래스 (모르는 값은 기본 그룹이면 gray, 아니면 blue) */
export function groupAccent(color: string | null, isDefault: boolean) {
  if (color && color in ACCENT) return ACCENT[color as GroupColor];
  return isDefault ? ACCENT.gray : ACCENT.blue;
}
