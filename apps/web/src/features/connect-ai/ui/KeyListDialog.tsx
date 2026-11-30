'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { addedDateLabel, addedMonthDay } from '@/shared/lib/period';
import { revokeAiKey, type AiKeyItem } from '../api/keys';
import { dangerBtn, Dialog, textBtn } from './Dialog';

/**
 * 연결 키 관리 (이미지 MCP연동 12·13·14): 이름 · 만든 날 · 마지막 사용(안 쓴 키는 '사용 전') · 폐기.
 * 폐기는 줄 안에서 한 번 더 묻고, 폐기하면 그 키로 연결한 AI는 바로 끊긴다. 키가 없으면 빈 상태
 */
export function KeyListDialog({
  keys,
  onRevoked,
  onNew,
  canCreate,
  onClose,
}: {
  keys: AiKeyItem[];
  onRevoked: (id: string) => void;
  onNew: () => void;
  /** 5개를 다 만들었으면 '새 키 만들기'를 누를 수 없다 */
  canCreate: boolean;
  onClose: () => void;
}) {
  // 폐기를 누른 줄은 확인 상자로 바뀐다
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const revoke = async (id: string) => {
    setBusy(true);
    setError(null);
    const ok = await revokeAiKey(id);
    setBusy(false);
    if (!ok) return setError('키를 폐기하지 못했어요. 다시 시도해 주세요.');
    setConfirmId(null);
    onRevoked(id);
  };

  return (
    <Dialog title="연결 키" onClose={onClose}>
      <p className="text-caption">
        키를 폐기하면 그 키로 연결한 AI는 더 이상 기록을 다룰 수 없어요.
      </p>
      {keys.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <span className="text-body-lg font-semibold">
            아직 만든 키가 없어요
          </span>
          <span className="text-caption text-fg-muted">
            키를 만들어 Claude에 넣으면 연결돼요.
          </span>
        </div>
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
            confirmId === k.key_id ? (
              <div
                key={k.key_id}
                role="alert"
                className="my-2 flex flex-col gap-2 rounded-card border border-line-control bg-card p-3.5 text-caption font-semibold"
              >
                ‘{k.name}’ 키를 폐기할까요? 이 키로 연결한 AI는 바로 연결이
                끊겨요.
                {error && (
                  <span className="font-normal text-error">{error}</span>
                )}
                <div className="flex justify-end gap-1 font-normal">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmId(null);
                      setError(null);
                    }}
                    className="h-8 rounded-full px-3 text-small hover:bg-hover"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void revoke(k.key_id)}
                    className={`${dangerBtn} disabled:opacity-60`}
                  >
                    폐기
                  </button>
                </div>
              </div>
            ) : (
              <div
                key={k.key_id}
                role="row"
                className="grid grid-cols-[1.3fr_1fr_1fr_auto] items-center gap-2 border-t border-line px-1 py-2 text-caption"
              >
                <span role="cell" className="truncate font-semibold">
                  {k.name}
                </span>
                <span role="cell">{addedMonthDay(k.created_at)}</span>
                <span role="cell">
                  {k.last_used_at ? addedDateLabel(k.last_used_at) : '사용 전'}
                </span>
                <span role="cell" className="w-12 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmId(k.key_id);
                      setError(null);
                    }}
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
          disabled={!canCreate}
          className="flex h-8 items-center gap-1.5 rounded-full bg-secondary px-3 text-small font-semibold hover:bg-secondary-hover disabled:cursor-not-allowed disabled:opacity-40"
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
