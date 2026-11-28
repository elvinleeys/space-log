'use client';

import {
  useActionState,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  isEmail,
  isNicknameValid,
  isPasswordValid,
} from '@/shared/lib/authRules';
import { Button } from '@/shared/ui/Button';
import { Checkbox } from '@/shared/ui/Checkbox';
import { FieldError } from '@/shared/ui/FieldError';
import { TextField } from '@/shared/ui/TextField';
import { signUp, type SignUpState } from '../api/signUp';
import { PasswordChecks } from '@/shared/ui/PasswordChecks';

interface SignUpFormProps {
  next: string;
  onFailed: (failed: boolean) => void;
  /** 이미 가입된 이메일일 때 '로그인하기' */
  onGoLogin: () => void;
  footer: ReactNode;
}

/** 회원가입 (시안 C1~C4). 오류는 제출한 뒤에 보여 준다 */
export function SignUpForm({
  next,
  onFailed,
  onGoLogin,
  footer,
}: SignUpFormProps) {
  const [server, action, pending] = useActionState<SignUpState, FormData>(
    signUp,
    {},
  );
  // 서버 실패(A3)는 화면 위쪽 안내로 올린다
  useEffect(() => onFailed(Boolean(server.failed)), [server, onFailed]);
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agree, setAgree] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [tried, setTried] = useState(false);
  const [emailChanged, setEmailChanged] = useState(false);

  const nicknameError =
    tried && !isNicknameValid(nickname)
      ? '닉네임은 2~12자로 정해 주세요.'
      : undefined;
  const emailError =
    tried && !isEmail(email)
      ? '이메일 주소를 다시 확인해 주세요. 예: name@example.com'
      : undefined;
  const duplicate = server.duplicateEmail && !emailChanged;
  // 확인 칸이 비밀번호 길이만큼 차면 제출 전에도 바로 알려 준다
  const confirmError =
    confirm &&
    confirm !== password &&
    (tried || confirm.length >= password.length)
      ? '비밀번호가 서로 달라요.'
      : tried && !confirm
        ? '비밀번호를 한 번 더 입력해 주세요.'
        : undefined;
  const agreeError = tried && !agree;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    setTried(true);
    setEmailChanged(false);
    const ok =
      isNicknameValid(nickname) &&
      isEmail(email) &&
      isPasswordValid(password) &&
      confirm === password &&
      agree;
    if (!ok) e.preventDefault();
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
        label="닉네임"
        name="nickname"
        autoComplete="nickname"
        placeholder="2~12자 입력"
        value={nickname}
        readOnly={pending}
        error={nicknameError}
        hint="우주에서 불릴 이름이에요 · 2~12자"
        onChange={(e) => setNickname(e.target.value)}
      />
      <TextField
        label="이메일"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="name@example.com"
        value={email}
        readOnly={pending}
        error={
          emailError ??
          (duplicate ? (
            <>
              이미 가입된 이메일이에요.{' '}
              <button
                type="button"
                onClick={onGoLogin}
                className="font-semibold text-link hover:underline"
              >
                로그인하기
              </button>
            </>
          ) : undefined)
        }
        onChange={(e) => {
          setEmail(e.target.value);
          setEmailChanged(true);
        }}
      />
      <div className="flex flex-col gap-2">
        <TextField
          label="비밀번호"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="8자 이상"
          revealable
          revealed={revealed}
          onRevealedChange={setRevealed}
          value={password}
          readOnly={pending}
          error={server.passwordError}
          onChange={(e) => setPassword(e.target.value)}
        />
        <PasswordChecks password={password} tried={tried} />
      </div>
      <TextField
        label="비밀번호 확인"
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
      <div className="flex flex-col gap-2">
        <Checkbox
          name="agree"
          checked={agree}
          onChange={setAgree}
          invalid={agreeError}
        >
          {/* shortcut: 약관·개인정보 처리방침 페이지가 아직 없어 글자만 둔다, 페이지가 생기면 링크로 */}
          <span className="font-semibold">이용약관</span>과{' '}
          <span className="font-semibold">개인정보 처리방침</span>에 동의해요{' '}
          <span className="text-fg-faint">(필수)</span>
        </Checkbox>
        {agreeError && (
          <FieldError>약관에 동의해야 가입할 수 있어요.</FieldError>
        )}
      </div>
      <Button type="submit" className="mt-1" busy={pending}>
        {pending ? '가입하는 중' : '가입하기'}
      </Button>
      {footer}
    </form>
  );
}
