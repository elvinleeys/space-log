import { describe, expect, it } from 'vitest';
import { MEMO_MAX, validateUpdateRecordRequest } from './update-record';

describe('validateUpdateRecordRequest', () => {
  it('메모는 쓴 그대로, 공백뿐이면 null', () => {
    expect(
      validateUpdateRecordRequest({ original_context: '  첫 줄\n둘째 줄 ' }),
    ).toEqual({ ok: true, value: { original_context: '  첫 줄\n둘째 줄 ' } });
    expect(validateUpdateRecordRequest({ original_context: '   ' })).toEqual({
      ok: true,
      value: { original_context: null },
    });
    expect(validateUpdateRecordRequest({ original_context: null })).toEqual({
      ok: true,
      value: { original_context: null },
    });
  });

  it('링크는 http·https만, 앞뒤 공백을 떼고 빈 값은 지우기', () => {
    expect(
      validateUpdateRecordRequest({ source_url: ' https://a.test/x ' }),
    ).toEqual({ ok: true, value: { source_url: 'https://a.test/x' } });
    expect(validateUpdateRecordRequest({ source_url: '' })).toEqual({
      ok: true,
      value: { source_url: null },
    });
    expect(
      validateUpdateRecordRequest({ source_url: 'javascript:alert(1)' }).ok,
    ).toBe(false);
  });

  it('고칠 칸이 없거나, 글자가 아니거나, 메모가 너무 길면 INVALID_INPUT', () => {
    for (const input of [
      {},
      null,
      [],
      { title: 'x' },
      { original_context: 3 },
      { source_url: {} },
      { original_context: '가'.repeat(MEMO_MAX + 1) },
    ])
      expect(validateUpdateRecordRequest(input)).toMatchObject({
        ok: false,
        code: 'INVALID_INPUT',
      });
    expect(
      validateUpdateRecordRequest({ original_context: '가'.repeat(MEMO_MAX) })
        .ok,
    ).toBe(true);
  });
});

describe('메모에 옮기기 (move_analysis)', () => {
  it('true만, 다른 칸과 같이 보낼 수 없다', () => {
    expect(validateUpdateRecordRequest({ move_analysis: true })).toEqual({
      ok: true,
      value: { move_analysis: true },
    });
    expect(validateUpdateRecordRequest({ move_analysis: 'yes' }).ok).toBe(
      false,
    );
    expect(
      validateUpdateRecordRequest({
        move_analysis: true,
        original_context: 'x',
      }).ok,
    ).toBe(false);
  });
});
