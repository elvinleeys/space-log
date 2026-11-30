'use client';

import { Download, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { DOWNLOADS, INSTALL_NOTES, INSTALL_STEPS } from '../model/content';

/**
 * '수집앱 설치하기' 버튼과 설치 안내 창 (시안 F-27 설치 안내). 랜딩과 계정 영역에서 쓴다.
 * 주소 끝에 #install을 붙여 들어오면 창이 열린 채로 뜬다
 */
export function InstallButton({
  className,
  openOnHash = false,
  children,
}: {
  className: string;
  /** 버튼 안 내용. 주지 않으면 아이콘 + '수집앱 설치하기' */
  children?: ReactNode;
  /** 주소의 #install로 창을 여는 버튼. 화면에 버튼이 둘이라 한쪽에만 준다 */
  openOnHash?: boolean;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!openOnHash) return;
    // 주소의 #install은 브라우저에서만 알 수 있어, 화면이 뜬 뒤에 맞춘다
    const sync = () => window.location.hash === '#install' && setOpen(true);
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [openOnHash]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children ?? (
          <>
            <Download aria-hidden="true" className="size-4 opacity-85" />
            수집앱 설치하기
          </>
        )}
      </button>
      {/* 좁은 화면에서는 위쪽 버튼 줄이 숨겨지므로 창은 body에 그린다 */}
      {open &&
        createPortal(
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.6)] p-4 backdrop-blur-[4px]"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="수집앱 설치하기"
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-full w-full max-w-[600px] [scrollbar-width:none] flex-col gap-5 overflow-y-auto rounded-window border border-line-strong bg-panel p-6 text-left"
            >
              <div className="flex items-center gap-2">
                <h2 className="flex-1 text-[20px] font-semibold">
                  수집앱 설치하기
                </h2>
                <button
                  type="button"
                  aria-label="닫기"
                  onClick={() => setOpen(false)}
                  className="grid size-9 place-items-center rounded-full hover:bg-hover"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
              <p className="text-[15px]">
                바탕화면의 우주인에게 끌어다 놓으면, Spacelog에 저장됩니다.
              </p>
              <ul className="flex flex-col gap-2.5">
                {DOWNLOADS.map((d) => (
                  <li key={d.href}>
                    <a
                      href={d.href}
                      className="flex h-12 items-center gap-2.5 rounded-full border border-field-line px-5 text-[15px] font-semibold text-fg transition-transform duration-200 ease-press hover:bg-hover active:scale-[0.98]"
                    >
                      <Download
                        aria-hidden="true"
                        className="size-[18px] opacity-85"
                      />
                      {d.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="h-px flex-none bg-line-strong" />
              {INSTALL_STEPS.map(({ os, steps }) => (
                <section key={os} className="flex flex-col gap-2">
                  <h3 className="text-[15px] font-semibold">{os}</h3>
                  <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-caption text-pretty break-keep text-fg-muted">
                    {steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </section>
              ))}
              <div className="h-px flex-none bg-line-strong" />
              <ul className="flex flex-col gap-1.5 text-[12px] leading-[1.5] text-pretty break-keep text-[rgba(255,255,255,0.56)]">
                {INSTALL_NOTES.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
