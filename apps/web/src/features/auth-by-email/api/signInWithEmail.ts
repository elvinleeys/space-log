'use server';

import { redirect } from 'next/navigation';
import { createSessionClient } from '@/shared/api/supabase/server';
import { isEmail, safeNextPath } from '@/shared/lib/authRules';

export interface EmailLoginState {
  emailError?: string;
  passwordError?: string;
  /** 화면 단위 실패 안내 (A3) */
  failed?: boolean;
}

export async function signInWithEmail(
  _prev: EmailLoginState,
  formData: FormData,
): Promise<EmailLoginState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!isEmail(email))
    return {
      emailError: '이메일 주소를 다시 확인해 주세요. 예: name@example.com',
    };
  if (!password) return { passwordError: '비밀번호를 입력해 주세요.' };

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === 'invalid_credentials')
      return {
        passwordError:
          '이메일 또는 비밀번호가 맞지 않아요. 다시 확인해 주세요.',
      };
    console.error('이메일 로그인 실패', error.code, error.message);
    return { failed: true };
  }
  // redirect는 예외로 동작하므로 try 밖에서 부른다
  redirect(safeNextPath(String(formData.get('next') ?? '')) ?? '/');
}
