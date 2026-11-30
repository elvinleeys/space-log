'use client';

import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** AI 연결 창의 틀: 가운데 카드, 제목 + ✕, Esc로 닫기 (시안 '기록 넣기 창' 틀) */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // 흐림 효과가 있는 목록 창 안에서 불러도 화면 가운데에 뜨도록 body에 그린다
  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(0,0,0,0.5)] p-4 backdrop-blur-[6px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[560px] max-h-full min-w-0 flex-[0_1_440px] flex-col rounded-window border border-line-strong bg-dialog"
      >
        <div className="flex flex-none items-center gap-2 py-3 pr-3 pl-4">
          <span className="flex-1 text-caption font-semibold">{title}</span>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-full hover:bg-hover"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-8 pb-8">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export const primaryBtn =
  'h-10 rounded-full bg-accent px-4 text-caption font-semibold transition-transform duration-200 ease-press active:scale-95';
export const textBtn = 'h-10 rounded-full px-3 text-caption hover:bg-hover';
export const dangerBtn =
  'h-8 rounded-full border border-error-line bg-error-surface px-3 text-small font-semibold text-error';
