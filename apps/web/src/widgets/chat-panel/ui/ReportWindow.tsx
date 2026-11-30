'use client';

import type { ChatReport } from '@space-log/shared';
import {
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  X,
} from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { NEXT_HEAD, reportText } from '@/entities/chat';
import { reportLayout } from '../lib/reportLayout';

const footBtn =
  'flex h-10 items-center gap-1.5 rounded-full border border-field-line px-4 text-caption transition-transform duration-200 ease-press active:scale-95';
const label = 'text-tiny text-fg-muted';

/**
 * 긴 답 새 창 (시안 '긴 답 새 창', 화면정의서 F-21): 요약 창(핵심 1줄 + 요약 3개) ↔ 전체 보고서.
 * 아래 '복사' · '기록으로 저장'. 자리는 챗봇 창을 보고 계산해 ref로 둔다 (매번 바뀌는 화면 좌표라 JSX style을 쓰지 않는다)
 */
export function ReportWindow({
  report,
  saved,
  chatBox,
  onToggleSave,
  onToast,
  onClose,
}: {
  report: ChatReport;
  saved: boolean;
  /** 챗봇 창 사각형 (요약 창 높이를 맞춘다) */
  chatBox: () => DOMRect | null;
  onToggleSave: () => void;
  onToast: (message: string) => void;
  onClose: () => void;
}) {
  const [full, setFull] = useState(false);
  const [page, setPage] = useState(false);
  const el = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const place = () => {
      const s = el.current?.style;
      if (!s) return;
      const box = chatBox();
      const l = reportLayout(
        { width: window.innerWidth, height: window.innerHeight },
        box && { top: box.top, bottom: box.bottom },
        full,
      );
      setPage(l.mode === 'page');
      if (l.mode === 'page') {
        s.left = s.width = s.top = s.bottom = '';
        return;
      }
      s.left = `${l.left}px`;
      s.width = `${l.width}px`;
      s.top = `${l.top}px`;
      s.bottom = `${l.bottom}px`;
    };
    place();
    body.current?.scrollTo({ top: 0 });
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [full, chatBox]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportText(report));
      onToast('답을 복사했어요');
    } catch {
      onToast('복사하지 못했어요');
    }
  };

  const section = (h: string, items: string[]) =>
    items.length > 0 && (
      <section key={h} className="flex flex-col gap-2">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em]">{h}</h3>
        <ul className="flex list-disc flex-col gap-1.5 pl-[18px] text-caption leading-[1.6] text-[rgba(255,255,255,0.86)]">
          {items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
    );

  return (
    <section
      ref={el}
      role="dialog"
      aria-label={report.title}
      className={`fixed z-[44] flex flex-col overflow-hidden bg-chat ${page ? 'inset-0 z-[90]' : 'rounded-window border border-[rgba(255,255,255,0.14)] shadow-float'}`}
    >
      <header className="flex min-h-14 flex-none items-center gap-2 border-b border-[rgba(255,255,255,0.1)] py-1.5 pr-1.5 pl-5">
        {page && (
          <button
            type="button"
            onClick={onClose}
            className="-ml-3 flex h-11 flex-none items-center gap-1 pr-2 text-[16px]"
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
            대화로
          </button>
        )}
        <span className="min-w-0 flex-1 truncate text-[17px] font-semibold">
          {report.title}
        </span>
        {!page && (
          <button
            type="button"
            aria-label="새 창 닫기"
            onClick={onClose}
            className="grid size-8 flex-none place-items-center rounded-full hover:bg-hover"
          >
            <X
              aria-hidden="true"
              strokeWidth={1.5}
              className="size-7 opacity-80"
            />
          </button>
        )}
      </header>

      <div
        ref={body}
        className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pt-6 pb-8"
      >
        {full ? (
          <>
            <button
              type="button"
              onClick={() => setFull(false)}
              className="-my-2 -ml-1 flex h-8 items-center gap-0.5 self-start text-caption text-[rgba(255,255,255,0.72)] hover:text-fg"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              요약으로
            </button>
            <p className="text-body text-pretty">{report.intro}</p>
            {section('한눈에 보기', report.overview)}
            {report.groups.map((g) =>
              section(`${g.name} · ${g.count}개`, g.items),
            )}
            {section(
              '자주 나온 낱말',
              report.words.map((w) => `${w.word} · ${w.count}번`),
            )}
            {section(NEXT_HEAD, report.next)}
          </>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <span className={label}>핵심</span>
              <p className="text-[17px] leading-[1.5] font-semibold text-pretty">
                {report.key}
              </p>
            </div>
            {report.points.length > 0 && (
              <div className="flex flex-col gap-3">
                <span className={label}>요약</span>
                {report.points.map((p, i) => (
                  <div key={p} className="flex gap-2.5">
                    <span className="grid size-5 flex-none place-items-center rounded-full bg-[rgba(255,255,255,0.12)] text-tiny">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-caption leading-[1.6] text-pretty text-[rgba(255,255,255,0.86)]">
                      {p}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setFull(true)}
              className="flex h-8 items-center gap-0.5 self-start text-caption text-[rgba(255,255,255,0.72)] hover:text-fg"
            >
              전체 보고서 보기
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </>
        )}
      </div>

      <footer className="flex flex-none justify-end gap-2 border-t border-[rgba(255,255,255,0.1)] px-4 py-3">
        <button type="button" onClick={() => void copy()} className={footBtn}>
          <Copy aria-hidden="true" className="size-[15px]" />
          복사
        </button>
        <button
          type="button"
          onClick={onToggleSave}
          aria-pressed={saved}
          title={
            saved
              ? '다시 누르면 저장을 취소해요'
              : '이 답을 분류 안 된 기록으로 저장해요'
          }
          className={`${footBtn} ${saved ? 'bg-[rgba(255,255,255,0.12)]' : ''}`}
        >
          {saved ? (
            <BookmarkCheck aria-hidden="true" className="size-[15px]" />
          ) : (
            <BookmarkPlus aria-hidden="true" className="size-[15px]" />
          )}
          {saved ? '기록으로 저장됨' : '기록으로 저장'}
        </button>
      </footer>
    </section>
  );
}
