'use client';

import { useActionState, useState, type FormEvent } from 'react';
import { isPasswordValid } from '@/shared/lib/authRules';
import { Button } from '@/shared/ui/Button';
import { CircleAlert } from 'lucide-react';
import { Notice } from '@/shared/ui/Notice';
import { PasswordChecks } from '@/shared/ui/PasswordChecks';
import { TextField } from '@/shared/ui/TextField';
import { updatePassword, type NewPasswordState } from '../api/updatePassword';

/** 새 비밀번호 정하기 (시안 없음: 회원가입의 비밀번호·확인 칸과 조건 칩을 그대로 씀) */
export function NewPasswordForm() {
  const [state, action, pending] = useActionState<NewPasswordState, FormData>(
    updatePassword,
    {},
  );
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [tried, setTried] = useState(false);

  const confirmError =
    confirm &&
    confirm !== password &&
    (tried || confirm.length >= password.length)
      ? '비밀번호가 서로 달라요.'
      : tried && !confirm
        ? '비밀번호를 한 번 더 입력해 주세요.'
        : state.confirmError;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    setTried(true);
    if (!isPasswordValid(password) || confirm !== password) e.preventDefault();
  };

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-3"
    >
      {state.failed && (
        <Notice icon={<CircleAlert />} role="alert">
          비밀번호를 바꾸지 못했어요. 다시 시도해 주세요.
        </Notice>
      )}
      <div className="flex flex-col gap-2">
        <TextField
          label="새 비밀번호"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="8자 이상"
          revealable
          revealed={revealed}
          onRevealedChange={setRevealed}
          value={password}
          readOnly={pending}
          error={state.passwordError}
          onChange={(e) => setPassword(e.target.value)}
        />
        <PasswordChecks password={password} tried={tried} />
      </div>
      <TextField
        label="새 비밀번호 확인"
        name="confirm"
        type="password"
        autoComplete="new-password"
        placeholder="한 번 더 입력"
        revealed={revealed}
        value={confirm}
        readOnly={pending}
        error={confirmError}
        onChange={(e) => setConfirm(e.target.value)}
      />
      <Button type="submit" className="mt-2" busy={pending}>
        {pending ? '바꾸는 중' : '비밀번호 바꾸기'}
      </Button>
    </form>
  );
}
