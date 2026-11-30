import {
  DEFAULT_GROUP_COLOR,
  GROUP_COLORS,
  GROUP_SHAPES,
  type GroupColor,
  type GroupShape,
} from '@space-log/shared';

// 그룹 색의 밝은 값 (globals.css --color-group-*-light와 같다). Space 기록 점·이름표 숫자에 쓴다
const LIGHT: Record<GroupColor, string> = {
  blue: '#8fb4ff',
  orange: '#ffb07a',
  purple: '#c4a8ff',
  pink: '#ff8fcf',
  green: '#6fdcaa',
  red: '#ff8f7a',
  sky: '#7fe3ff',
  gray: '#cfd6e6',
};

const toColor = (color: string | null, isDefault: boolean): GroupColor =>
  color && color in LIGHT
    ? (color as GroupColor)
    : isDefault
      ? DEFAULT_GROUP_COLOR
      : GROUP_COLORS[0];

export const toShape = (
  shape: string | null,
  isDefault: boolean,
): GroupShape =>
  (GROUP_SHAPES as readonly string[]).includes(shape ?? '')
    ? (shape as GroupShape)
    : isDefault
      ? 'nebula'
      : 'basic';

export const groupLightHex = (color: string | null, isDefault: boolean) =>
  LIGHT[toColor(color, isDefault)];

/**
 * 행성 그림 주소 (apps/web/public/space/planets). 그림은 docs/design/assets 원본을 apps/web/scripts/space-images.py로 줄여 만든다:
 * 3D용은 긴 쪽 512px(기본 모양은 공 자리만 자른 정사각형), 작은 칸에 쓰는 thumb은 긴 쪽 160px.
 * 색은 미리 칠한 파일을 쓴다 (Safari는 canvas filter를 지원하지 않아 시안처럼 칠할 수 없다). 지구·탐사선은 색이 없다.
 * gray는 성운만 있어 다른 모양이면 파랑 파일을 쓴다
 */
export function planetImage(
  shape: string | null,
  color: string | null,
  isDefault: boolean,
  size: 'full' | 'thumb' = 'full',
) {
  const dir = size === 'thumb' ? '/space/planets/thumb' : '/space/planets';
  const s = toShape(shape, isDefault);
  if (s === 'earth' || s === 'probe') return `${dir}/planet-${s}.webp`;
  const c = toColor(color, isDefault);
  const file = c === 'gray' && s !== 'nebula' ? 'blue' : c;
  return `${dir}/planet-${s}-${file}.webp`;
}
