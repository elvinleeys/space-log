'use client';

import {
  useActionState,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { isEmail } from '@/shared/lib/authRules';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { signInWithEmail, type EmailLoginState } from '../api/signInWithEmail';

interface EmailLoginFormProps {
  next: string;
  /** 서버 실패(A3) 안내를 화면 위쪽에 띄울 때 */
  onFailed: (failed: boolean) => void;
  /** 칸을 고치기 시작할 때 (화면 위 안내 박스를 지울 때) */
  onEdit?: () => void;
  /** '비밀번호를 잊었어요' 자리 (비밀번호 재설정 기능이 넣는다) */
  forgotPassword?: (
    email: string,
    showEmailError: (message: string) => void,
  ) => ReactNode;
  footer: ReactNode;
}

/** 이메일 로그인 (시안 B1~B3). 형식 검사는 제출할 때만 */
export function EmailLoginForm({
  next,
  onFailed,
  onEdit,
  forgotPassword,
  footer,
}: EmailLoginFormProps) {
  const [state, action, pending] = useActionState<EmailLoginState, FormData>(
    signInWithEmail,
    {},
  );
  // 서버 실패(A3)는 화면 위쪽 안내로 올린다
  useEffect(() => onFailed(Boolean(state.failed)), [state, onFailed]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localEmailError, setLocalEmailError] = useState<string>();
  // 고치면 해당 칸 오류는 사라진다
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);

  const emailError =
    localEmailError ?? (touchedEmail ? undefined : state.emailError);
  const passwordError = touchedPassword ? undefined : state.passwordError;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (!isEmail(email)) {
      e.preventDefault();
      setLocalEmailError(
        '이메일 주소를 다시 확인해 주세요. 예: name@example.com',
      );
      return;
    }
    setTouchedEmail(false);
    setTouchedPassword(false);
  };

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="next" value={next} />
      <TextField
        label="이메일"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="name@example.com"
        value={email}
        readOnly={pending}
        error={emailError}
        onChange={(e) => {
          setEmail(e.target.value);
          setLocalEmailError(undefined);
          setTouchedEmail(true);
          onEdit?.();
        }}
      />
      <TextField
        label="비밀번호"
        labelAside={forgotPassword?.(email, (m) => setLocalEmailError(m))}
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="비밀번호"
        revealable
        value={password}
        readOnly={pending}
        error={passwordError}
        onChange={(e) => {
          setPassword(e.target.value);
          setTouchedPassword(true);
          onEdit?.();
        }}
      />
      <Button
        type="submit"
        className="mt-2"
        busy={pending}
        disabled={!email || !password}
      >
        {pending ? '로그인하는 중' : '로그인'}
      </Button>
      {footer}
    </form>
  );
}
