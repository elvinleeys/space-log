'use client';

import type { ChatAction } from '@space-log/shared';
import {
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  SquareArrowOutUpRight,
} from 'lucide-react';
import { chipsFor } from '@/entities/chat';
import { groupAccent } from '@/entities/group';
import { addedMonthDay } from '@/shared/lib/period';
import { ACTION_LABEL, GREETING, type ChatBubble } from '../model/types';

const fine = 'text-tiny';

/**
 * 대화 말풍선들 (시안 '챗봇 우주먼지' chatRows·chatTyping·chatFollow).
 * 답은 받는 대로 글이 늘어난다. 첫 글이 오기 전에는 '떠올리는 중이에요'
 */
export function ChatThread({
  bubbles,
  busy,
  onAsk,
  onOpenRecord,
  onOpenFaq,
  onAction,
  onToggleSave,
  onRead,
}: {
  bubbles: ChatBubble[];
  busy: boolean;
  onAsk: (q: string) => void;
  onOpenRecord: (recordId: string) => void;
  onOpenFaq: () => void;
  /** 바로가기 버튼 */
  onAction: (action: ChatAction) => void;
  /** '기록으로 저장' / 저장 취소 */
  onToggleSave: (key: string) => void;
  /** 긴 답 '새 창으로 보기' */
  onRead: (key: string) => void;
}) {
  const asked = bubbles.filter((b) => b.role === 'user').map((b) => b.text);
  const last = bubbles.at(-1);
  const waiting = busy && (!last || last.role === 'user' || !last.text);
  const all: ChatBubble[] = [
    {
      key: 'hello',
      role: 'assistant',
      text: GREETING,
      sources: [],
      action: null,
    },
    ...bubbles,
  ];
  return (
    <>
      {all.map((b) =>
        b.role === 'user' ? (
          <span
            key={b.key}
            className="max-w-[86%] self-end rounded-[16px_16px_4px_16px] bg-fg px-3.5 py-2.5 text-caption whitespace-pre-wrap text-ink"
          >
            {b.text}
          </span>
        ) : b.text || !b.streaming ? (
          <div
            key={b.key}
            className="flex max-w-[86%] flex-col items-start gap-1.5 self-start"
          >
            <div className="flex flex-col gap-3 rounded-window border border-line-strong bg-field px-4 py-3.5">
              {/* 긴 답(보고서)은 196px까지만 보이고 아래가 흐려진다 (시안) */}
              <span
                className={`text-caption leading-[1.6] text-pretty whitespace-pre-wrap ${b.failed ? 'text-fg-muted' : ''} ${b.report ? 'max-h-[196px] overflow-hidden [mask-image:linear-gradient(to_bottom,#000_55%,transparent)]' : ''}`}
              >
                {b.text}
              </span>
              {b.report && !b.streaming && (
                <button
                  type="button"
                  onClick={() => onRead(b.key)}
                  className={`-mt-1.5 flex h-8 items-center gap-1 self-start rounded-full border border-[rgba(255,255,255,0.3)] px-3 ${fine} transition-transform duration-200 ease-press active:scale-95`}
                >
                  새 창으로 보기
                  <SquareArrowOutUpRight
                    aria-hidden="true"
                    className="size-3"
                  />
                </button>
              )}
              {b.sources.map((s) => (
                <button
                  key={s.record_id}
                  type="button"
                  title="이 기록 열기"
                  onClick={() => onOpenRecord(s.record_id)}
                  className="flex items-center gap-2.5 rounded-[12px] border border-line-control bg-card px-3 py-2.5 text-left hover:bg-[rgba(255,255,255,0.1)]"
                >
                  <i
                    className={`block size-4 flex-none rounded-full ${groupAccent(s.group_color, s.group_is_default).bg}`}
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-caption font-semibold">
                      {s.title}
                    </span>
                    <span
                      className={`truncate ${fine} text-fg-muted tabular-nums`}
                    >
                      {s.group_name} · {addedMonthDay(s.created_at)} · {s.kind}
                    </span>
                  </span>
                </button>
              ))}
              {!b.streaming && (b.messageId || b.action) && (
                <div className="flex flex-wrap items-center gap-2">
                  {b.messageId && (
                    <button
                      type="button"
                      onClick={() => onToggleSave(b.key)}
                      aria-pressed={!!b.savedRecordId}
                      title={
                        b.savedRecordId
                          ? '다시 누르면 저장을 취소해요'
                          : '이 답을 분류 안 된 기록으로 저장해요'
                      }
                      className={`flex h-8 items-center gap-1.5 rounded-full border border-field-line px-3 ${fine} transition-transform duration-200 ease-press active:scale-95 ${b.savedRecordId ? 'bg-[rgba(255,255,255,0.12)]' : ''}`}
                    >
                      {b.savedRecordId ? (
                        <BookmarkCheck
                          aria-hidden="true"
                          className="size-[13px]"
                        />
                      ) : (
                        <BookmarkPlus
                          aria-hidden="true"
                          className="size-[13px]"
                        />
                      )}
                      {b.savedRecordId ? '기록으로 저장됨' : '기록으로 저장'}
                    </button>
                  )}
                  {b.action && (
                    <button
                      type="button"
                      onClick={() => b.action && onAction(b.action)}
                      className={`flex h-8 items-center gap-1 rounded-full border border-field-line px-3 ${fine} transition-transform duration-200 ease-press active:scale-95`}
                    >
                      {ACTION_LABEL[b.action]}
                      <ArrowRight aria-hidden="true" className="size-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : null,
      )}
      {waiting && (
        <span className="self-start rounded-[16px_16px_16px_4px] bg-hover px-3.5 py-2.5 text-caption text-fg-muted">
          떠올리는 중이에요
        </span>
      )}
      {!busy && (
        <div className="flex max-w-full flex-col items-start gap-2 self-start">
          {bubbles.length > 0 && (
            <span className="rounded-[16px_16px_16px_4px] bg-hover px-3.5 py-2.5 text-caption">
              다른 궁금한 게 있으신가요?
            </span>
          )}
          <div className="flex flex-wrap gap-1.5">
            {chipsFor(asked).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onAsk(q)}
                className={`h-8 rounded-full border border-dashed border-[rgba(255,255,255,0.28)] px-3 ${fine} whitespace-nowrap text-[rgba(255,255,255,0.72)] transition-transform duration-200 ease-press active:scale-95`}
              >
                {q}
              </button>
            ))}
            <button
              type="button"
              onClick={onOpenFaq}
              className={`flex h-8 items-center gap-1 rounded-full border border-[rgba(255,255,255,0.3)] px-3 ${fine} whitespace-nowrap transition-transform duration-200 ease-press active:scale-95`}
            >
              자주 묻는 질문
              <ArrowRight aria-hidden="true" className="size-3" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
