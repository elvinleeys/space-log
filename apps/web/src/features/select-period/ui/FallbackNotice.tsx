'use client';

import { X } from 'lucide-react';
import { useState } from 'react';

/** 첫 진입에 오늘 기록이 없어 '이번 주'로 열었을 때 기간 바 아래 왼쪽 끝 안내 (N7). X를 누를 때까지 남는다 */
export function FallbackNotice() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div
      role="status"
      className="flex w-fit items-center gap-0.5 rounded-full bg-tip py-1 pr-1 pl-4 text-small font-semibold text-ink"
    >
      오늘은 기록이 없어 이번 주로 보여드려요.
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="안내 닫기"
        className="grid size-8 flex-none place-items-center rounded-full hover:bg-[rgba(0,0,0,0.06)]"
      >
        <X aria-hidden="true" className="size-3.5 opacity-70" />
      </button>
    </div>
  );
}
