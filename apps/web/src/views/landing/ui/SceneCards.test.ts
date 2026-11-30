import { describe, expect, it } from 'vitest';
import { nextTurn } from './SceneCards';

// 카드 장면 수: 쉽게 저장 4, 쉽게 찾기 2, 물어보기 2
describe('nextTurn', () => {
  it('카드 안의 장면을 차례로 넘긴다', () => {
    expect(nextTurn({ card: 0, scene: 0 }, -1)).toEqual({ card: 0, scene: 1 });
  });

  it('마지막 장면 뒤에는 다음 카드의 첫 장면, 마지막 카드 뒤에는 처음 카드', () => {
    expect(nextTurn({ card: 0, scene: 3 }, -1)).toEqual({ card: 1, scene: 0 });
    expect(nextTurn({ card: 2, scene: 1 }, -1)).toEqual({ card: 0, scene: 0 });
  });

  it('마우스를 올린 카드는 끝나면 그 카드의 처음으로 돌아간다', () => {
    expect(nextTurn({ card: 1, scene: 1 }, 1)).toEqual({ card: 1, scene: 0 });
  });
});
