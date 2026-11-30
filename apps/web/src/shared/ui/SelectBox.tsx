'use client';

import { Check, Minus } from 'lucide-react';

/** 목록 체크박스 (시안: 끄면 흰 테두리, 켜면 파란 면 + 체크, 일부만 고르면 가로줄). 누르는 칸은 28px */
export function SelectBox({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean | 'mixed';
  onChange: () => void;
  label: string;
  /** 고를 것이 없을 때 (빈 목록의 '전체 선택') */
  disabled?: boolean;
}) {
  const on = checked !== false;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      disabled={disabled}
      className="grid size-7 flex-none place-items-center disabled:cursor-default"
    >
      <span
        aria-hidden="true"
        // 체크·가로줄은 늘 흰색 (머리줄처럼 흐린 글자색 안에 있어도 물려받지 않게)
        className={`grid size-[18px] place-items-center rounded-[5px] border-[1.5px] text-fg ${on ? 'border-accent bg-accent' : 'border-checkbox-strong'}`}
      >
        {checked === 'mixed' && <Minus className="size-3" strokeWidth={3} />}
        {checked === true && <Check className="size-3" strokeWidth={3} />}
      </span>
    </button>
  );
}
