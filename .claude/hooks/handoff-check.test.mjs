// 실행: node --test .claude/hooks/handoff-check.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rotate, checkToday, splitSections } from './handoff-check.mjs';

const doc = (dates) =>
  dates.flatMap((d) => [`## ${d}`, '', '### 오늘 한 일', `- ${d} 작업`, '']);

test('섹션이 3개를 넘으면 오래된 것을 옮기고 최근 3개만 남긴다', () => {
  const { keep, moved } = rotate(
    doc(['2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28']),
  );
  assert.deepEqual(
    moved.map((s) => s.date),
    ['2026-11-25'],
  );
  assert.deepEqual(
    splitSections(keep).sections.map((s) => s.date),
    ['2026-11-26', '2026-11-27', '2026-11-28'],
  );
});

test('3개 이하면 그대로 둔다', () => {
  const lines = doc(['2026-11-27', '2026-11-28']);
  const { keep, moved } = rotate(lines);
  assert.equal(moved.length, 0);
  assert.deepEqual(keep, lines);
});

test("'실패한 접근'이 없으면 위반, '- 없음'이면 통과", () => {
  assert.equal(
    checkToday(['## 2026-11-28', '### 오늘 한 일', '- 작업']).length,
    1,
  );
  assert.deepEqual(
    checkToday(['## 2026-11-28', '### 실패한 접근', '- 없음']),
    [],
  );
});

test('실패한 접근 항목은 → 형식이어야 한다', () => {
  const p = checkToday([
    '## 2026-11-28',
    '### 실패한 접근',
    '- 글꼴을 바꿔 봄',
  ]);
  assert.match(p[0], /시도한 것 → 실패 이유/);
});

test("'에러 발생'만 적은 막힌 곳은 위반", () => {
  const p = checkToday([
    '## 2026-11-28',
    '### 막힌 곳',
    '- 업로드에서 에러 발생',
    '### 실패한 접근',
    '- 없음',
  ]);
  assert.equal(p.length, 1);
  assert.match(p[0], /실제 에러 메시지/);
  assert.match(p[0], /코드 위치/);
});

test('실제 메시지와 파일:줄이 있으면 통과', () => {
  const p = checkToday([
    '## 2026-11-28',
    '### 막힌 곳',
    '- 업로드 완료 알림 오류 `UNAUTHORIZED: invalid token` (apps/web/src/app/api/records/route.ts:42) → 토큰 갱신 결정 필요',
    '### 실패한 접근',
    '- next/font/local로 로드 → 빌드 오류 `Module not found` (apps/web/src/app/layout.tsx:7)',
  ]);
  assert.deepEqual(p, []);
});

test('에러와 무관한 막힌 곳은 메시지 없이도 통과', () => {
  const p = checkToday([
    '## 2026-11-28',
    '### 막힌 곳',
    '- PRD 작성자 답변 대기',
    '### 실패한 접근',
    '- 없음',
  ]);
  assert.deepEqual(p, []);
});

test('csv 등 데이터·이미지 파일 경로도 코드 위치로 인정한다', () => {
  const p = checkToday([
    '## 2026-11-28',
    '### 막힌 곳',
    '- pytest 실패 `AssertionError` (apps/worker/tests/fixtures/sample_cp949.csv) → 줄바꿈 고정 필요',
    '### 실패한 접근',
    '- 없음',
  ]);
  assert.deepEqual(p, []);
});

test("'오류 코드'·'실패 안내 문구'처럼 이름만 말하는 줄은 에러 줄로 보지 않는다", () => {
  const p = checkToday([
    '## 2026-11-28',
    '### 막힌 곳',
    '- AI 활용 꺼짐 그룹 거절 오류 코드 미정 → 팀 결정 필요',
    '- 분석 실패 안내 문구 미정 → 디자인 확인 필요',
    '### 실패한 접근',
    '- 없음',
  ]);
  assert.deepEqual(p, []);
});

test('이름 표현과 실제 에러가 같은 줄에 있으면 여전히 검사한다', () => {
  const p = checkToday([
    '## 2026-11-28',
    '### 막힌 곳',
    '- 오류 코드 정하다가 저장에서 에러 발생',
    '### 실패한 접근',
    '- 없음',
  ]);
  assert.equal(p.length, 1);
});
