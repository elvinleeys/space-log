'use client';

import { useEffect } from 'react';

/** 화면 아래 잠깐 뜨는 안내 (2.2초 뒤 onDone). message가 null이면 그리지 않는다 */
export function Toast({
  message,
  onDone,
}: {
  message: string | null;
  onDone: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed bottom-safe-[88px] left-1/2 z-50 -translate-x-1/2 rounded-full border border-line-strong bg-panel-2 px-4 py-2.5 text-caption whitespace-nowrap shadow-float"
    >
      {message}
    </div>
  );
}
