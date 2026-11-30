import { describe, expect, it } from 'vitest';
import { groupLightHex, planetImage, toShape } from './planet';

describe('행성 그림', () => {
  it('작은 칸에는 thumb 폴더의 그림을 쓴다', () => {
    expect(planetImage('ring', 'red', false, 'thumb')).toBe(
      '/space/planets/thumb/planet-ring-red.webp',
    );
    expect(planetImage('earth', 'red', false, 'thumb')).toBe(
      '/space/planets/thumb/planet-earth.webp',
    );
  });

  it('모양·색에 맞는 파일, 지구·탐사선은 색 없음', () => {
    expect(planetImage('ring', 'red', false)).toBe(
      '/space/planets/planet-ring-red.webp',
    );
    expect(planetImage('earth', 'red', false)).toBe(
      '/space/planets/planet-earth.webp',
    );
    expect(planetImage('basic', 'gray', true)).toBe(
      '/space/planets/planet-basic-blue.webp',
    );
  });

  it('모르는 값: 기본 그룹은 회색 성운, 나머지는 파랑 기본 행성', () => {
    expect(planetImage(null, null, true)).toBe(
      '/space/planets/planet-nebula-gray.webp',
    );
    expect(planetImage('star', 'cyan', false)).toBe(
      '/space/planets/planet-basic-blue.webp',
    );
    expect(toShape(undefined as unknown as null, true)).toBe('nebula');
    expect(groupLightHex('cyan', true)).toBe('#cfd6e6');
  });
});
