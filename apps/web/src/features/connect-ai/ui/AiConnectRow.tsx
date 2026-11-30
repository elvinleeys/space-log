'use client';

import { ChevronRight, Plug } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { listConnectedApps, type ConnectedApp } from '../api/apps';
import { AppListDialog } from './AppListDialog';
import { ConnectDialog } from './ConnectDialog';

/**
 * 계정 영역의 AI 연결 줄. [연결하기]는 연결 방법 창, 연결된 앱이 있으면 '연결된 앱 n개 · 관리' 줄.
 * 연결 자체는 Claude에서 OAuth(Spacelog 로그인 → 허용)로 하므로 창을 닫을 때 목록을 다시 읽는다
 */
export function AiConnectRow() {
  const [apps, setApps] = useState<ConnectedApp[]>([]);
  const [open, setOpen] = useState<'connect' | 'list' | null>(null);
  const reload = useCallback(async () => {
    const list = await listConnectedApps();
    if (list) setApps(list);
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);

  const close = () => {
    setOpen(null);
    void reload();
  };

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
          onClick={() => setOpen('connect')}
          className="h-8 flex-none rounded-full bg-secondary px-3 text-small font-semibold whitespace-nowrap transition-transform duration-200 ease-press active:scale-95"
        >
          연결하기
        </button>
      </div>
      {apps.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen('list')}
          className="flex h-9 items-center rounded-row bg-card px-3 text-small hover:bg-hover"
        >
          <span className="flex-1 text-left font-semibold">
            연결된 앱 {apps.length}개
          </span>
          <span className="text-fg-muted">관리</span>
          <ChevronRight
            aria-hidden="true"
            className="ml-1 size-3.5 text-fg-muted"
          />
        </button>
      )}
      {open === 'connect' && <ConnectDialog onClose={close} />}
      {open === 'list' && (
        <AppListDialog
          apps={apps}
          onDisconnected={(id) =>
            setApps((list) => list.filter((a) => a.clientId !== id))
          }
          onNew={() => setOpen('connect')}
          onClose={close}
        />
      )}
    </div>
  );
}
