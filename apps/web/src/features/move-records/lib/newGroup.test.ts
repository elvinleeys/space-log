import { describe, expect, it } from 'vitest';
import { nextGroupColor, nextNewGroupName } from './newGroup';

describe('새 그룹 이름', () => {
  it('없으면 새 그룹 1', () => {
    expect(nextNewGroupName(['분류 안 된 기록', '제품 기획'])).toBe(
      '새 그룹 1',
    );
  });

  it('가장 큰 번호 다음 (빠진 번호는 채우지 않는다)', () => {
    expect(nextNewGroupName(['새 그룹 1', '새 그룹 3', '새 그룹 2'])).toBe(
      '새 그룹 4',
    );
    expect(nextNewGroupName(['새 그룹 7'])).toBe('새 그룹 8');
  });

  it('비슷하지만 다른 이름은 세지 않는다', () => {
    expect(nextNewGroupName(['새 그룹', '새 그룹 2개', '내 새 그룹 5'])).toBe(
      '새 그룹 1',
    );
  });
});

describe('새 그룹 색', () => {
  it('돌려 가며 고른다', () => {
    expect(nextGroupColor(0)).toBe('blue');
    expect(nextGroupColor(6)).toBe('sky');
    expect(nextGroupColor(7)).toBe('blue');
    expect(nextGroupColor(1)).toBe('orange');
  });
});
