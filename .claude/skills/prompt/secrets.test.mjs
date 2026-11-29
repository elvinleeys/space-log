// node --test .claude/skills/prompt/secrets.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { looksSecret } from './secrets.mjs';

test('비밀값이 든 prompt는 걸러낸다', () => {
  // 이번에 붙여 넣은 보고와 같은 모양 (값은 가짜)
  assert.ok(
    looksSecret(`WORKER_SECRET=${'a1'.repeat(32)} (앞서 보내 드린 값)`),
  );
  assert.ok(looksSecret('QDRANT_API_KEY: abcd1234efgh5678'));
  assert.ok(looksSecret('키는 sk-proj-abcdefghijklmnop1234 입니다'));
  assert.ok(looksSecret('eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.sig'));
  assert.ok(looksSecret(`토큰 ${'f'.repeat(40)} 로 확인`));
});

test('보통 prompt와 값 없는 설명은 남긴다', () => {
  for (const t of [
    '커밋하고 PR 올려줘',
    'Render에 Qdrant·임베딩 값과 WORKER_SECRET까지 넣고 main으로 재배포했습니다.',
    'WORKER_SECRET= 은 비워 두면 거부한다',
    'QDRANT_URL, QDRANT_API_KEY, EMBEDDING_API_KEY를 넣어 주세요',
    'WORKER_SECRET=**** 로 가렸어요',
    '커밋 4313c60 확인해줘',
  ])
    assert.equal(looksSecret(t), false, t);
});
