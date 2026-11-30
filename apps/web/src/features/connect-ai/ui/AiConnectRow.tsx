'use client';

import { ChevronRight, Plug } from 'lucide-react';
import { useState } from 'react';
import { newKey, type AiKey } from '../model/keys';
import { KeyCreateDialog } from './KeyCreateDialog';
import { KeyListDialog } from './KeyListDialog';

/** 계정 영역의 AI 연결 줄 (AI 연결 시안 A안 a01). 화면만 있고 실제 연결은 아직 없다 */
export function AiConnectRow() {
  const [keys, setKeys] = useState<AiKey[]>([]);
  const [open, setOpen] = useState<'create' | 'list' | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="grid size-8 flex-none place-items-center rounded-full bg-card-2">
          <Plug aria-hidden="true" className="size-4" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-caption font-semibold">AI 연결</span>
          <span className="text-small text-pretty break-keep text-fg-muted">
            Claude에서 기록을 찾고 저장해요
          </span>
        </span>
        <button
          type="button"
          onClick={() => setOpen('create')}
          className="h-8 flex-none rounded-full bg-secondary px-3 text-small font-semibold whitespace-nowrap transition-transform duration-200 ease-press active:scale-95"
        >
          키 발급
        </button>
      </div>
      {keys.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen('list')}
          className="flex h-9 items-center rounded-row bg-card px-3 text-small hover:bg-hover"
        >
          <span className="flex-1 text-left font-semibold">
            연결 키 {keys.length}개
          </span>
          <span className="text-fg-muted">관리</span>
          <ChevronRight
            aria-hidden="true"
            className="ml-1 size-3.5 text-fg-muted"
          />
        </button>
      )}
      {open === 'create' && (
        <KeyCreateDialog
          onCreate={(name) =>
            setKeys((list) => [newKey(name, list.length), ...list])
          }
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'list' && (
        <KeyListDialog
          keys={keys}
          onRevoke={(id) => setKeys((list) => list.filter((k) => k.id !== id))}
          onNew={() => setOpen('create')}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
