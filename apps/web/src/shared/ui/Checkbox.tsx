'use client';

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

interface CheckboxProps {
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  invalid?: boolean;
  children: ReactNode;
}

/** 로그인 화면 체크박스 (시안: 켜면 흰 면 + 검정 체크) */
export function Checkbox({
  name,
  checked,
  onChange,
  invalid = false,
  children,
}: CheckboxProps) {
  const border = checked
    ? 'border-fg bg-fg'
    : invalid
      ? 'border-checkbox-error'
      : 'border-checkbox-strong';
  return (
    <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-2.5 text-caption text-fg">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-invalid={invalid || undefined}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={`flex size-5 shrink-0 items-center justify-center rounded-checkbox border-[1.5px] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus ${border}`}
      >
        {checked && <Check className="size-3.5 text-ink" strokeWidth={3} />}
      </span>
      <span>{children}</span>
    </label>
  );
}
