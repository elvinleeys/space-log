'use server';

import { redirect } from 'next/navigation';
import { createSessionClient } from '@/shared/api/supabase/server';
import {
  isEmail,
  isNicknameValid,
  isPasswordValid,
  safeNextPath,
} from '@/shared/lib/authRules';

export interface SignUpState {
  nicknameError?: string;
  emailError?: string;
  /** 이미 가입된 이메일 (C4) */
  duplicateEmail?: boolean;
  passwordError?: string;
  confirmError?: string;
  agreeError?: string;
  failed?: boolean;
}

export async function signUp(
  _prev: SignUpState,
  formData: FormData,
): Promise<SignUpState> {
  const nickname = String(formData.get('nickname') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirm') ?? '');
  const agreed = formData.get('agree') === 'on';

  // 화면에서 먼저 검사하지만 서버도 같은 규칙으로 다시 확인한다
  const errors: SignUpState = {};
  if (!isNicknameValid(nickname))
    errors.nicknameError = '닉네임은 2~12자로 정해 주세요.';
  if (!isEmail(email))
    errors.emailError =
      '이메일 주소를 다시 확인해 주세요. 예: name@example.com';
  if (!isPasswordValid(password))
    errors.passwordError = '비밀번호는 8자 이상, 영문과 숫자를 함께 써 주세요.';
  if (!confirm) errors.confirmError = '비밀번호를 한 번 더 입력해 주세요.';
  else if (confirm !== password)
    errors.confirmError = '비밀번호가 서로 달라요.';
  if (!agreed) errors.agreeError = '약관에 동의해야 가입할 수 있어요.';
  if (Object.keys(errors).length) return errors;

  const supabase = await createSessionClient();
  // 닉네임은 user_metadata.name으로 넘긴다 → 가입 트리거가 app_user.display_name에 복사 (supabase/migrations 초기 테이블)
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name: nickname } },
  });
  if (error) {
    if (error.code === 'user_already_exists' || error.code === 'email_exists')
      return { duplicateEmail: true };
    if (error.code === 'weak_password')
      return {
        passwordError: '비밀번호는 8자 이상, 영문과 숫자를 함께 써 주세요.',
      };
    console.error('회원가입 실패', error.code, error.message);
    return { failed: true };
  }
  redirect(safeNextPath(String(formData.get('next') ?? '')) ?? '/');
}
