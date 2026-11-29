'use client';

import { X } from 'lucide-react';
import { useEffect, useState } from 'react';

/**
 * 첫 진입에 오늘 기록이 없어 '이번 주'로 열었을 때 기간 바 아래 왼쪽 끝 안내 (N7, 시안 '이번 주' 토스트).
 * 화면이 뜨고 0.9초 뒤 나타나 X를 누를 때까지 남는다
 */
export function FallbackNotice() {
  const [open, setOpen] = useState(false);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(t);
  }, []);
  if (!open || closed) return null;
  return (
    <div
      role="status"
      className="flex w-fit max-w-full items-center gap-1 rounded-[22px] bg-fg py-1.5 pr-1.5 pl-5 text-caption text-ink shadow-float"
    >
      오늘은 기록이 없어 이번 주로 보여드려요.
      <button
        type="button"
        onClick={() => setClosed(true)}
        aria-label="이번 주 안내 닫기"
        className="grid size-7 flex-none place-items-center rounded-full hover:bg-[rgba(0,0,0,0.06)]"
      >
        <X aria-hidden="true" className="size-3.5 opacity-60" />
      </button>
    </div>
  );
}
