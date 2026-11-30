'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { addedMonthDay } from '@/shared/lib/period';
import { disconnectApp, type ConnectedApp } from '../api/apps';
import { dangerBtn, Dialog, textBtn } from './Dialog';

/**
 * 연결된 앱 관리 (이전 연결 키 관리 창과 같은 모양): 앱 이름 · 연결한 날 · 연결 끊기.
 * 끊기는 줄 안에서 한 번 더 묻고, 끊으면 그 앱의 토큰이 바로 무효가 된다. 앱이 없으면 빈 상태
 */
export function AppListDialog({
  apps,
  onDisconnected,
  onNew,
  onClose,
}: {
  apps: ConnectedApp[];
  onDisconnected: (clientId: string) => void;
  onNew: () => void;
  onClose: () => void;
}) {
  // 끊기를 누른 줄은 확인 상자로 바뀐다
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const disconnect = async (id: string) => {
    setBusy(true);
    setError(null);
    const ok = await disconnectApp(id);
    setBusy(false);
    if (!ok) return setError('연결을 끊지 못했어요. 다시 시도해 주세요.');
    setConfirmId(null);
    onDisconnected(id);
  };

  return (
    <Dialog title="연결된 앱" onClose={onClose}>
      <p className="text-caption">
        연결을 끊으면 그 앱은 더 이상 내 기록을 다룰 수 없어요.
      </p>
      {apps.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <span className="text-body-lg font-semibold">
            아직 연결한 앱이 없어요
          </span>
          <span className="text-caption text-fg-muted">
            Claude에 서버 주소를 넣고 [허용]을 누르면 연결돼요.
          </span>
        </div>
      ) : (
        <div role="table" aria-label="연결된 앱" className="flex flex-col">
          <div
            role="row"
            className="grid grid-cols-[1.6fr_1fr_auto] gap-2 px-1 pb-2.5 text-small text-fg-muted"
          >
            <span role="columnheader">이름</span>
            <span role="columnheader">연결한 날</span>
            <span role="columnheader" />
          </div>
          {apps.map((a) =>
            confirmId === a.clientId ? (
              <div
                key={a.clientId}
                role="alert"
                className="my-2 flex flex-col gap-2 rounded-card border border-line-control bg-card p-3.5 text-caption font-semibold"
              >
                ‘{a.name}’ 연결을 끊을까요? 이 앱은 바로 내 기록을 다룰 수
                없어요.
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
                    onClick={() => void disconnect(a.clientId)}
                    className={`${dangerBtn} disabled:opacity-60`}
                  >
                    연결 끊기
                  </button>
                </div>
              </div>
            ) : (
              <div
                key={a.clientId}
                role="row"
                className="grid grid-cols-[1.6fr_1fr_auto] items-center gap-2 border-t border-line px-1 py-2 text-caption"
              >
                <span role="cell" className="truncate font-semibold">
                  {a.name}
                </span>
                <span role="cell">{addedMonthDay(a.grantedAt)}</span>
                <span role="cell" className="text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmId(a.clientId);
                      setError(null);
                    }}
                    className="h-8 rounded-full px-2 text-small whitespace-nowrap hover:bg-hover"
                  >
                    연결 끊기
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
          <Plus aria-hidden="true" className="size-3.5" />
          새로 연결하기
        </button>
        <button type="button" onClick={onClose} className={textBtn}>
          닫기
        </button>
      </div>
    </Dialog>
  );
}
