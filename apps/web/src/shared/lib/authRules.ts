// 로그인·회원가입 입력 규칙 (시안 docs/design/spacelog-login.html, supabase/config.jsonc와 같은 기준)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

export interface PasswordChecks {
  /** 8자 이상 */
  length: boolean;
  /** 영문과 숫자 함께 */
  lettersDigits: boolean;
}

export function checkPassword(value: string): PasswordChecks {
  return {
    length: value.length >= 8,
    lettersDigits: /[A-Za-z]/.test(value) && /\d/.test(value),
  };
}

export function isPasswordValid(value: string): boolean {
  const c = checkPassword(value);
  return c.length && c.lettersDigits;
}

/** 닉네임 2~12자 (앞뒤 공백 제외) */
export function isNicknameValid(value: string): boolean {
  const n = value.trim().length;
  return n >= 2 && n <= 12;
}

/** 로그인 뒤 돌아갈 주소. 같은 사이트의 상대 경로만 허용하고 그 밖은 null (열린 리다이렉트 방지) */
export function safeNextPath(value: string | null | undefined): string | null {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.startsWith('/\\')
  )
    return null;
  return value;
}
