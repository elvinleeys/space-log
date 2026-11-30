'use client';

import { MessageSquarePlus, Trash2 } from 'lucide-react';
import type { ConversationListResponse } from '@space-log/shared';

type Item = ConversationListResponse['conversations'][number];

/** 시안 대화 목록의 시각: 방금, n분 전, n시간 전, M.DD */
function whenOf(iso: string, now = Date.now()): string {
  const min = Math.floor((now - Date.parse(iso)) / 60_000);
  if (min < 1) return '방금';
  if (min < 60) return `${min}분 전`;
  if (min < 24 * 60) return `${Math.floor(min / 60)}시간 전`;
  const d = new Date(iso);
  return `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, '0')}`;
}

/** 대화 목록 (시안 '대화 목록'). 누르면 이어 보고, 휴지통으로 지운다. 아래 '새 대화' */
export function ConversationList({
  items,
  onOpen,
  onRemove,
  onNew,
}: {
  items: Item[];
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
  onNew: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-3">
        {items.length === 0 && (
          <span className="px-1 py-6 text-center text-caption text-fg-muted">
            아직 나눈 대화가 없어요
          </span>
        )}
        {items.map((c) => (
          <div
            key={c.conversation_id}
            className="flex h-12 flex-none items-center gap-1 rounded-[12px] border border-[rgba(255,255,255,0.14)] bg-card pr-1.5 hover:bg-hover"
          >
            <button
              type="button"
              onClick={() => onOpen(c.conversation_id)}
              className="flex h-full min-w-0 flex-1 items-center gap-2.5 pl-3.5 text-left"
            >
              <span className="min-w-0 flex-1 truncate text-caption font-semibold">
                {c.title}
              </span>
              <span className="flex-none text-tiny text-fg-muted tabular-nums">
                {whenOf(c.updated_at)}
              </span>
            </button>
            <button
              type="button"
              aria-label={`${c.title} 대화 지우기`}
              onClick={() => onRemove(c.conversation_id)}
              className="grid size-9 flex-none place-items-center rounded-full text-fg-muted hover:bg-hover hover:text-fg"
            >
              <Trash2 aria-hidden="true" className="size-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="sticky bottom-0 flex-none p-3 pt-0">
        <button
          type="button"
          onClick={onNew}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent text-caption font-semibold transition-transform duration-200 ease-press active:scale-[0.98]"
        >
          <MessageSquarePlus aria-hidden="true" className="size-4" />새 대화
        </button>
      </div>
    </div>
  );
}
