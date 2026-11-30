'use client';

import { Logo } from '@space-log/ui';
import { CircleAlert, Clock, Mail } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { EmailLoginForm } from '@/features/auth-by-email';
import { GoogleLoginButton } from '@/features/auth-by-google';
import { ForgotPasswordButton, MailSentCard } from '@/features/reset-password';
import { SignUpForm } from '@/features/sign-up';
import { Button } from '@/shared/ui/Button';
import { Divider } from '@/shared/ui/Divider';
import { Notice } from '@/shared/ui/Notice';

type Mode = 'methods' | 'email' | 'signup' | 'mail-sent';

/** 로그인 페이지로 들어온 이유 (주소 ?from=, ?reason=) */
export type LoginReason =
  'logout' | 'expired' | 'failed' | 'link-expired' | null;

const NOTICES: Record<
  Exclude<LoginReason, null>,
  { icon?: ReactNode; text: string; alert?: boolean }
> = {
  logout: { text: '로그아웃했어요.\n다시 로그인하면 기록을 볼 수 있어요.' },
  expired: {
    icon: <Clock />,
    text: '오래 쓰지 않아 로그아웃됐어요.\n다시 로그인하면 보던 화면으로 돌아가요.',
  },
  failed: {
    icon: <CircleAlert />,
    text: '로그인하지 못했어요. 다시 시도해 주세요.',
    alert: true,
  },
  'link-expired': {
    icon: <Clock />,
    text: '비밀번호 재설정 링크가 만료됐어요.\n비밀번호를 잊었어요를 눌러 새 링크를 받아 주세요.',
  },
};

interface LoginScreenProps {
  next: string;
  reason: LoginReason;
}

/** 로그인·회원가입 한 화면 (시안 docs/design/spacelog-login.html의 A·B·C 상태) */
export function LoginScreen({ next, reason }: LoginScreenProps) {
  const [mode, setMode] = useState<Mode>(
    reason === 'link-expired' ? 'email' : 'methods',
  );
  const [notice, setNotice] = useState<LoginReason>(reason);
  const [serverFailed, setServerFailed] = useState(false);
  const [sentEmail, setSentEmail] = useState('');

  const go = (m: Mode) => {
    setMode(m);
    setNotice(null);
    setServerFailed(false);
  };
  const shown = serverFailed ? NOTICES.failed : notice ? NOTICES[notice] : null;

  return (
    <main className="fixed inset-0 flex overflow-auto bg-space p-6">
      <div
        className={`m-auto flex w-full flex-col gap-10 ${mode === 'mail-sent' ? 'max-w-auth-wide' : 'max-w-auth'}`}
      >
        <header className="flex flex-col gap-3 text-center">
          <h1 className="flex justify-center">
            <Logo className="h-12 w-auto narrow:h-14" />
          </h1>
          <p className="text-row text-field-hint">
            {mode === 'signup'
              ? '나만의 기록 스페이스를 만들어요'
              : '흩어진 기록을 한 곳에 모아보는 기록 스페이스'}
          </p>
        </header>

        {shown && (
          <div className="-mb-6">
            <Notice icon={shown.icon} role={shown.alert ? 'alert' : 'status'}>
              {shown.text}
            </Notice>
          </div>
        )}

        {mode === 'methods' && (
          <div className="flex flex-col gap-3">
            <GoogleLoginButton next={next} />
            <Button variant="outline" onClick={() => go('email')}>
              <Mail aria-hidden className="size-4 opacity-85" />
              이메일로 로그인
            </Button>
            <p className="flex items-center justify-center gap-1.5 pt-1 text-caption text-field-hint">
              처음이신가요?
              <Button variant="link" onClick={() => go('signup')}>
                회원가입
              </Button>
            </p>
          </div>
        )}

        {mode === 'email' && (
          <EmailLoginForm
            next={next}
            onFailed={setServerFailed}
            // 입력을 시작하면 링크 만료 안내(B5)는 사라진다
            onEdit={() => setNotice(null)}
            forgotPassword={(email, showEmailError) => (
              <ForgotPasswordButton
                email={email}
                showEmailError={showEmailError}
                onFailed={() => setServerFailed(true)}
                onSent={(sent) => {
                  setSentEmail(sent);
                  go('mail-sent');
                }}
              />
            )}
            footer={
              <p className="flex items-center justify-center text-caption text-field-hint">
                계정이 없나요?
                <Button
                  variant="link"
                  className="ml-1.5"
                  onClick={() => go('signup')}
                >
                  회원가입
                </Button>
                <Divider />
                <Button variant="subtle" onClick={() => go('methods')}>
                  다른 방법으로 로그인
                </Button>
              </p>
            }
          />
        )}

        {mode === 'signup' && (
          <SignUpForm
            next={next}
            onFailed={setServerFailed}
            onGoLogin={() => go('email')}
            footer={
              <p className="flex items-center justify-center text-caption text-field-hint">
                이미 계정이 있나요?
                <Button
                  variant="link"
                  className="ml-1.5"
                  onClick={() => go('email')}
                >
                  로그인
                </Button>
                <Divider />
                <Button variant="subtle" onClick={() => go('methods')}>
                  Google로 가입하기
                </Button>
              </p>
            }
          />
        )}

        {mode === 'mail-sent' && (
          <MailSentCard
            email={sentEmail}
            onBack={() => go('email')}
            onFailed={() => setServerFailed(true)}
          />
        )}

        {/* 시안처럼 약관 문단 자리는 늘 두고 글만 바꾼다 (회원가입·메일 보냄에서는 비어 있어도 세로 위치가 시안과 같아진다) */}
        <p className="-mt-6 text-center text-tiny leading-[1.6] text-fg-faint">
          {(mode === 'methods' || mode === 'email') &&
            '계속하면 이용약관과 개인정보 처리방침에 동의하는 것으로 봐요.'}
        </p>
      </div>
    </main>
  );
}
