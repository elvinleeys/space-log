'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { AiKey } from '../model/keys';
import { dangerBtn, Dialog, textBtn } from './Dialog';

/** 연결 키 목록과 폐기 (AI 연결 시안 A안 a08·a09) */
export function KeyListDialog({
  keys,
  onRevoke,
  onNew,
  onClose,
}: {
  keys: AiKey[];
  onRevoke: (id: string) => void;
  onNew: () => void;
  onClose: () => void;
}) {
  // 폐기를 누른 줄은 확인 상자로 바뀐다
  const [confirmId, setConfirmId] = useState<string | null>(null);
  return (
    <Dialog title="연결 키" onClose={onClose}>
      <p className="text-caption">
        키를 폐기하면 그 키로 연결한 AI는 더 이상 기록을 다룰 수 없어요.
      </p>
      {keys.length === 0 ? (
        <p className="rounded-card bg-card-2 p-4 text-center text-caption text-fg-muted">
          아직 만든 키가 없어요
        </p>
      ) : (
        <div role="table" aria-label="연결 키" className="flex flex-col">
          <div
            role="row"
            className="grid grid-cols-[1.3fr_1fr_1fr_auto] gap-2 px-1 pb-2.5 text-small text-fg-muted"
          >
            <span role="columnheader">이름</span>
            <span role="columnheader">만든 날</span>
            <span role="columnheader">마지막 사용</span>
            <span role="columnheader" className="w-12" />
          </div>
          {keys.map((k) =>
            confirmId === k.id ? (
              <div
                key={k.id}
                role="alert"
                className="my-2 flex flex-col gap-2 rounded-card border border-line-control bg-card p-3.5 text-caption font-semibold"
              >
                ‘{k.name}’ 키를 폐기할까요? 이 키로 연결한 AI는 바로 연결이
                끊겨요.
                <div className="flex justify-end gap-1 font-normal">
                  <button
                    type="button"
                    onClick={() => setConfirmId(null)}
                    className="h-8 rounded-full px-3 text-small hover:bg-hover"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRevoke(k.id);
                      setConfirmId(null);
                    }}
                    className={dangerBtn}
                  >
                    폐기
                  </button>
                </div>
              </div>
            ) : (
              <div
                key={k.id}
                role="row"
                className="grid grid-cols-[1.3fr_1fr_1fr_auto] items-center gap-2 border-t border-line px-1 py-2 text-caption"
              >
                <span role="cell" className="truncate font-semibold">
                  {k.name}
                </span>
                <span role="cell">{k.createdAt}</span>
                <span role="cell">{k.lastUsedAt ?? '사용 전'}</span>
                <span role="cell" className="w-12 text-right">
                  <button
                    type="button"
                    onClick={() => setConfirmId(k.id)}
                    className="h-8 rounded-full px-2 text-small hover:bg-hover"
                  >
                    폐기
                  </button>
                </span>
              </div>
            ),
          )}
        </div>
      )}
      <div className="mt-auto flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onNew}
          className="flex h-8 items-center gap-1.5 rounded-full bg-secondary px-3 text-small font-semibold hover:bg-secondary-hover"
        >
          <Plus aria-hidden="true" className="size-3.5" />새 키 만들기
        </button>
        <button type="button" onClick={onClose} className={textBtn}>
          닫기
        </button>
      </div>
    </Dialog>
  );
}
