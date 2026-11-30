'use client';

import type { ChatAction } from '@space-log/shared';
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { FAQ_QUESTIONS, faqEntryOf } from '@/entities/chat';
import { ACTION_LABEL } from '../model/types';

/** 자주 묻는 질문 (시안 '자주 묻는 질문', 화면정의서 F-22). 처음엔 모두 닫혀 있고 누르면 답이 펼쳐진다 */
export function FaqView({
  onBack,
  onAction,
}: {
  onBack: () => void;
  onAction: (action: ChatAction) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2 py-3">
      <div className="flex flex-none items-center gap-3 pt-0.5 pb-2.5 pl-2">
        <span className="min-w-0 flex-1 text-tiny tracking-[0.04em] text-fg-muted">
          자주 묻는 질문 {FAQ_QUESTIONS.filter((f) => !f.soon).length}개 ·
          누르면 답이 펼쳐져요
        </span>
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 flex-none items-center gap-0.5 pr-1 pl-2 text-tiny whitespace-nowrap"
        >
          대화로 돌아가기
          <ChevronRight aria-hidden="true" className="size-3.5" />
        </button>
      </div>
      {FAQ_QUESTIONS.map(({ q, soon }) => {
        const on = open === q;
        const { answer: a, act } = faqEntryOf(q);
        return (
          <div
            key={q}
            className={`flex flex-none flex-col rounded-[11px] transition-colors duration-150 ${on ? 'bg-card-2' : 'hover:bg-[rgba(255,255,255,0.04)]'}`}
          >
            <button
              type="button"
              aria-expanded={on}
              onClick={() => setOpen(on ? null : q)}
              className="flex min-h-14 items-center gap-2.5 rounded-[11px] p-2 text-left"
            >
              <span className="grid size-[22px] flex-none place-items-center rounded-full border border-[rgba(255,255,255,0.3)] text-tiny font-semibold">
                Q
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span
                  className={`text-caption font-semibold ${soon ? 'text-[rgba(255,255,255,0.4)]' : ''}`}
                >
                  {soon ? `${q} (준비중)` : q}
                </span>
                {!on && (
                  <span
                    className={`truncate text-tiny ${soon ? 'text-[rgba(255,255,255,0.32)]' : 'text-fg-muted'}`}
                  >
                    {a.split('\n')[0]}
                  </span>
                )}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`size-3.5 flex-none opacity-60 transition-transform duration-200 ${on ? 'rotate-180' : ''}`}
              />
            </button>
            {on && (
              <div className="flex gap-2.5 pr-3 pb-3.5 pl-2">
                <span className="grid size-[22px] flex-none place-items-center rounded-full bg-fg text-tiny font-semibold text-ink">
                  A
                </span>
                <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5">
                  <span
                    className={`text-caption leading-[1.55] text-pretty whitespace-pre-wrap ${soon ? 'text-[rgba(255,255,255,0.4)]' : ''}`}
                  >
                    {a}
                  </span>
                  {act && (
                    <button
                      type="button"
                      onClick={() => onAction(act)}
                      className="flex h-8 items-center gap-1 rounded-full border border-[rgba(255,255,255,0.3)] px-3 text-tiny transition-transform duration-200 ease-press active:scale-95"
                    >
                      {ACTION_LABEL[act]}
                      <ArrowRight aria-hidden="true" className="size-3" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
