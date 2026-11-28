import { describe, expect, it } from 'vitest';
import {
  checkPassword,
  isEmail,
  isNicknameValid,
  isPasswordValid,
  safeNextPath,
} from './authRules';

describe('isEmail', () => {
  it('형식이 맞으면 통과 (앞뒤 공백 무시)', () => {
    expect(isEmail(' name@example.com ')).toBe(true);
  });
  it.each([
    'name',
    'name@',
    'name@example',
    'name@example.c',
    'na me@example.com',
  ])('%s 는 거절', (v) => expect(isEmail(v)).toBe(false));
});

describe('checkPassword', () => {
  it('8자 이상 + 영문·숫자', () => {
    expect(checkPassword('abcd1234')).toEqual({
      length: true,
      lettersDigits: true,
    });
    expect(isPasswordValid('abcd1234')).toBe(true);
  });
  it('숫자만이면 영문·숫자 조건 실패', () => {
    expect(checkPassword('12345678')).toEqual({
      length: true,
      lettersDigits: false,
    });
  });
  it('7자면 길이 실패', () => {
    expect(isPasswordValid('abc1234')).toBe(false);
  });
});

describe('isNicknameValid', () => {
  it('2~12자만', () => {
    expect(isNicknameValid('우주')).toBe(true);
    expect(isNicknameValid(' a ')).toBe(false);
    expect(isNicknameValid('가'.repeat(13))).toBe(false);
  });
});

describe('safeNextPath', () => {
  it('상대 경로만 허용', () => {
    expect(safeNextPath('/records/1?x=1')).toBe('/records/1?x=1');
    expect(safeNextPath('//evil.com')).toBeNull();
    expect(safeNextPath('/\\evil.com')).toBeNull();
    expect(safeNextPath('https://evil.com')).toBeNull();
    expect(safeNextPath(null)).toBeNull();
  });
});
