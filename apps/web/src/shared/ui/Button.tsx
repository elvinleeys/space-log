import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { LoadingDots } from './LoadingDots';

type Variant = 'primary' | 'google' | 'outline' | 'link' | 'subtle';

const VARIANTS: Record<Variant, string> = {
  // 흰 버튼 (로그인·가입하기)
  primary:
    'h-control-lg w-full bg-fg text-body font-semibold text-ink disabled:opacity-40',
  // Google 브랜드 규정 다크 버튼
  google:
    'h-control w-full gap-2.5 border border-google-line bg-google px-3 font-google text-caption font-medium tracking-[0.25px] text-google-fg disabled:opacity-60',
  // 테두리 버튼 ('이메일로 로그인')
  outline:
    'h-control w-full gap-2 border border-checkbox font-google text-caption font-medium tracking-[0.25px] text-fg',
  // 텍스트 링크 버튼 ('회원가입')
  link: 'h-8 px-1 font-semibold text-link hover:underline',
  // 보조 텍스트 버튼 ('다른 방법으로 로그인')
  // 시안: 호버하면 밝아지기만 하고 밑줄은 없다
  subtle: 'h-8 px-1 font-semibold text-fg-strong hover:text-fg',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  /** 진행 중: 누를 수 없고 글자 옆에 점 3개 */
  busy?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  busy = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const pressable =
    variant === 'link' || variant === 'subtle' ? '' : 'active:scale-95';
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`inline-flex items-center justify-center rounded-full transition-transform duration-200 ease-press ${pressable} ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {children}
      {busy && variant === 'primary' && <LoadingDots className="bg-ink" />}
    </button>
  );
}
