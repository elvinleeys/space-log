import { describe, expect, it } from 'vitest';
import { parseView } from './view';

describe('홈 보기 정하기', () => {
  it('주소가 먼저, 없으면 쿠키, 둘 다 없으면 List', () => {
    expect(parseView('space', 'list')).toBe('space');
    expect(parseView(undefined, 'space')).toBe('space');
    expect(parseView('3d', 'x')).toBe('list');
    expect(parseView()).toBe('list');
  });
});
