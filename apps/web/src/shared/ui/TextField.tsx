'use client';

import { Eye, EyeOff } from 'lucide-react';
import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { FieldError } from './FieldError';

interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id'
> {
  label: string;
  /** 라벨 줄 오른쪽 요소 ('비밀번호를 잊었어요') */
  labelAside?: ReactNode;
  error?: ReactNode;
  /** 오류가 없을 때 칸 아래에 늘 보이는 도움말 */
  hint?: ReactNode;
  /** 비밀번호 칸: 눈 버튼으로 보기·숨기기 */
  revealable?: boolean;
  /** 밖에서 보기 상태를 정할 때 (비밀번호 확인 칸은 비밀번호 칸을 따라감) */
  revealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
}

export function TextField({
  label,
  labelAside,
  error,
  hint,
  revealable = false,
  revealed,
  onRevealedChange,
  type = 'text',
  className = '',
  ...rest
}: TextFieldProps) {
  const id = useId();
  const [ownRevealed, setOwnRevealed] = useState(false);
  const isRevealed = revealed ?? ownRevealed;
  const toggle = () => {
    setOwnRevealed(!isRevealed);
    onRevealedChange?.(!isRevealed);
  };
  const isPassword = type === 'password';
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-small text-field-hint">
          {label}
        </label>
        {labelAside}
      </div>
      <div className="relative">
        <input
          id={id}
          type={isPassword && isRevealed ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`h-control-lg w-full rounded-full border bg-field px-[18px] text-body leading-body text-fg outline-none focus:border-link focus:shadow-focus-ring ${
            error ? 'border-field-line-error' : 'border-field-line'
          } ${revealable ? 'pr-[52px]' : ''} ${className}`}
          {...rest}
        />
        {revealable && (
          <button
            type="button"
            onClick={toggle}
            aria-label={isRevealed ? '비밀번호 숨기기' : '비밀번호 보기'}
            className="absolute top-1 right-1.5 flex size-10 items-center justify-center rounded-full text-fg/60 hover:bg-hover"
          >
            {isRevealed ? (
              <EyeOff className="size-[18px]" />
            ) : (
              <Eye className="size-[18px]" />
            )}
          </button>
        )}
      </div>
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : (
        hint && (
          <span
            id={`${id}-hint`}
            className="text-small leading-normal text-field-hint"
          >
            {hint}
          </span>
        )
      )}
    </div>
  );
}
