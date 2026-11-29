import { describe, expect, it } from 'vitest';
import { GROUP_NAME_MAX, validateGroupName } from './create-group';

describe('validateGroupName', () => {
  it('앞뒤 공백을 떼고 돌려준다', () => {
    expect(validateGroupName('  디자인 참고  ')).toEqual({
      ok: true,
      name: '디자인 참고',
    });
  });

  it('비었거나 공백뿐이거나 글자가 아니면 INVALID_INPUT', () => {
    for (const input of ['', '   ', undefined, 3])
      expect(validateGroupName(input)).toMatchObject({
        ok: false,
        code: 'INVALID_INPUT',
      });
  });

  it('최대 글자 수까지만 받는다', () => {
    expect(validateGroupName('가'.repeat(GROUP_NAME_MAX)).ok).toBe(true);
    expect(validateGroupName('가'.repeat(GROUP_NAME_MAX + 1)).ok).toBe(false);
  });
});
