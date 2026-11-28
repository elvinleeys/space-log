'use server';

import { redirect } from 'next/navigation';
import { createSessionClient } from '@/shared/api/supabase/server';
import { isPasswordValid } from '@/shared/lib/authRules';

export interface NewPasswordState {
  passwordError?: string;
  confirmError?: string;
  failed?: boolean;
}

export async function updatePassword(
  _prev: NewPasswordState,
  formData: FormData,
): Promise<NewPasswordState> {
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirm') ?? '');
  if (!isPasswordValid(password))
    return {
      passwordError: '비밀번호는 8자 이상, 영문과 숫자를 함께 써 주세요.',
    };
  if (!confirm) return { confirmError: '비밀번호를 한 번 더 입력해 주세요.' };
  if (confirm !== password) return { confirmError: '비밀번호가 서로 달라요.' };

  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  // 링크로 만든 세션이 없거나 끝났으면 링크 만료 안내로
  if (!data.user) redirect('/login?reason=link-expired');

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === 'same_password')
      return {
        passwordError: '지금 쓰는 비밀번호와 다른 비밀번호를 정해 주세요.',
      };
    if (error.code === 'weak_password')
      return {
        passwordError: '비밀번호는 8자 이상, 영문과 숫자를 함께 써 주세요.',
      };
    console.error('비밀번호 변경 실패', error.code, error.message);
    return { failed: true };
  }
  redirect('/');
}
