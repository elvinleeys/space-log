// 홈 검색: 제목·출처·메모에서 찾는다 (screens/03-space.md)
// 사용자 입력이 PostgREST or() 문법이나 LIKE 와일드카드로 해석되지 않게 이스케이프한다
// shortcut: 제목이 비어 파일 이름으로 보이는 기록은 파일 이름으로 찾지 못한다, record_file.original_name 검색이 필요해지면 DB 함수로 옮긴다
const SEARCH_COLUMNS = [
  'title',
  'source_url',
  'original_context',
  'information_content',
];

/** 검색어 최대 길이 (너무 긴 주소 검색값 방지) */
export const MAX_QUERY = 100;

/** PostgREST `.or()`에 넣을 ilike 조건. 검색어가 비면 null */
export function searchFilter(query: string): string | null {
  const q = query.trim().slice(0, MAX_QUERY);
  if (!q) return null;
  // LIKE: \ % _ 를 글자 그대로
  const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  // PostgREST: 큰따옴표로 감싸 , ( ) 를 값으로, 안의 " \ 는 \로 이스케이프
  const quoted = `"${pattern.replace(/["\\]/g, (c) => `\\${c}`)}"`;
  return SEARCH_COLUMNS.map((c) => `${c}.ilike.${quoted}`).join(',');
}
