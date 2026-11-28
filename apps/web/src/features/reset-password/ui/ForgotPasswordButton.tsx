'use client';

import { useTransition } from 'react';
import { sendResetEmail } from '../api/sendResetEmail';

interface ForgotPasswordButtonProps {
  email: string;
  /** 이메일 칸 아래 오류로 보여 줄 문구 */
  showEmailError: (message: string) => void;
  onSent: (email: string) => void;
  onFailed: () => void;
}

/** '비밀번호를 잊었어요' (시안 B1). 이메일 형식이 틀리면 칸 아래에 안내하고, 맞으면 재설정 메일을 보낸다 */
export function ForgotPasswordButton({
  email,
  showEmailError,
  onSent,
  onFailed,
}: ForgotPasswordButtonProps) {
  const [pending, startTransition] = useTransition();
  const onClick = () =>
    startTransition(async () => {
      const result = await sendResetEmail(email);
      if (result.ok) onSent(email.trim());
      else if (result.reason === 'invalid-email')
        showEmailError('비밀번호를 재설정할 이메일을 먼저 입력해 주세요.');
      else onFailed();
    });
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="h-6 text-small text-fg-soft hover:text-fg disabled:opacity-60"
    >
      비밀번호를 잊었어요
    </button>
  );
}
