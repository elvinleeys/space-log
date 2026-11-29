'use client';

import { useEffect } from 'react';

/** 하단 버튼 위에 잠깐 뜨는 안내 (시안: 흰 알약, 2.2초 뒤 onDone). message가 null이면 그리지 않는다 */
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
      className="fixed bottom-safe-[84px] left-1/2 z-50 max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-full bg-tip px-5 py-3 text-caption text-ink shadow-float"
    >
      {message}
    </div>
  );
}
