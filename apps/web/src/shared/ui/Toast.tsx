'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/** 잠깐 뜨는 안내 (시안: 흰 알약, 하단 버튼 위 가운데 bottom 76px, 2.4초 뒤 onDone). message가 null이면 그리지 않는다 */
export function Toast({
  message,
  onDone,
}: {
  message: string | null;
  onDone: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  // 흐림 효과가 있는 창(목록 창 등) 안에서 불러도 화면 기준 자리에 뜨도록 body에 그린다. 물어보기 말풍선이 떠 있으면 그 위로 (화면정의서 0-4)
  return createPortal(
    <div className="pointer-events-none fixed inset-x-4 bottom-safe-[76px] z-50 flex justify-center [body:has([data-ask-tip])_&]:bottom-[calc(124px+env(safe-area-inset-bottom))]">
      <div
        role="status"
        className="rounded-[22px] bg-fg px-5 py-3 text-center text-caption text-pretty break-keep text-ink shadow-float"
      >
        {message}
      </div>
    </div>,
    document.body,
  );
}
