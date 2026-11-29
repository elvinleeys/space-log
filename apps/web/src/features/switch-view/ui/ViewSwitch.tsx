'use client';

import { useCallback, useState } from 'react';
import { Toast } from '@/shared/ui/Toast';

// shortcut: Space 보기(B6)가 없어 List만 고를 수 있다, Space가 생기면 고른 보기를 쿠키에 기억하고 첫 진입에 그대로 연다 (screens/03-space.md)
/** 보기 전환 [List | Space] */
export function ViewSwitch() {
  const [toast, setToast] = useState<string | null>(null);
  const clear = useCallback(() => setToast(null), []);
  const btn =
    'h-8 flex-1 rounded-full px-1.5 text-small whitespace-nowrap transition-transform duration-200 ease-press active:scale-95';
  return (
    <div
      role="radiogroup"
      aria-label="보기 방식"
      className="flex h-10 gap-0.5 rounded-full border border-card-line bg-field p-[3px]"
    >
      <button
        type="button"
        role="radio"
        aria-checked
        className={`${btn} bg-switch-on`}
      >
        List
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={false}
        onClick={() => setToast('Space 보기는 준비 중이에요')}
        className={`${btn} hover:bg-hover`}
      >
        Space
      </button>
      <Toast message={toast} onDone={clear} />
    </div>
  );
}
