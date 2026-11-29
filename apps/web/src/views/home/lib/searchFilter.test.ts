import { describe, expect, it } from 'vitest';
import { MAX_QUERY, searchFilter } from './searchFilter';

describe('검색 조건', () => {
  it('빈 검색어는 조건 없음', () => {
    expect(searchFilter('   ')).toBeNull();
  });

  it('제목·출처·메모 네 칸을 ilike로 찾는다', () => {
    expect(searchFilter(' 회의 ')).toBe(
      [
        'title.ilike."%회의%"',
        'source_url.ilike."%회의%"',
        'original_context.ilike."%회의%"',
        'information_content.ilike."%회의%"',
      ].join(','),
    );
  });

  it('or() 문법 글자와 LIKE 와일드카드는 글자 그대로', () => {
    const f = searchFilter('a,b),title.eq.x%_"\\')!;
    expect(f.split(',title.ilike')).toHaveLength(1); // 사용자 입력으로 조건이 늘지 않는다
    expect(
      f.startsWith('title.ilike."%a,b),title.eq.x\\\\%\\\\_\\"\\\\\\\\%"'),
    ).toBe(true);
  });

  it('너무 긴 검색어는 자른다', () => {
    const f = searchFilter('가'.repeat(MAX_QUERY + 50))!;
    expect(f.split(',')[0]).toBe(`title.ilike."%${'가'.repeat(MAX_QUERY)}%"`);
  });
});
