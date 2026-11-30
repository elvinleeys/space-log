'use client';

import { AI_KEY_LIMIT } from '@space-log/shared';
import { ChevronRight, Plug } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { listAiKeys, type AiKeyItem } from '../api/keys';
import { KeyCreateDialog } from './KeyCreateDialog';
import { KeyListDialog } from './KeyListDialog';

/**
 * 계정 영역의 AI 연결 줄 (이미지 MCP연동 1·2·3). 키가 없으면 '연결 키 n개 · 관리' 줄이 없고,
 * 5개를 다 만들면 [키 발급]을 누를 수 없고 이유와 할 일을 한 줄로 알린다
 */
export function AiConnectRow() {
  const [keys, setKeys] = useState<AiKeyItem[]>([]);
  const [open, setOpen] = useState<'create' | 'list' | null>(null);
  const reload = useCallback(async () => {
    const list = await listAiKeys();
    if (list) setKeys(list);
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);

  const full = keys.length >= AI_KEY_LIMIT;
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
          disabled={full}
          aria-describedby={full ? 'ai-key-full' : undefined}
          className="h-8 flex-none rounded-full bg-secondary px-3 text-small font-semibold whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
        >
          키 발급
        </button>
      </div>
      {full && (
        <p id="ai-key-full" className="text-tiny text-pretty break-keep">
          키는 {AI_KEY_LIMIT}개까지 만들 수 있어요. 쓰지 않는 키를 폐기한 뒤
          만들어 주세요.
        </p>
      )}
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
          onCreated={(item) => setKeys((list) => [item, ...list])}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'list' && (
        <KeyListDialog
          keys={keys}
          onRevoked={(id) =>
            setKeys((list) => list.filter((k) => k.key_id !== id))
          }
          onNew={() => setOpen(full ? 'list' : 'create')}
          canCreate={!full}
          onClose={() => {
            setOpen(null);
            void reload();
          }}
        />
      )}
    </div>
  );
}
