'use client';

import { useCallback, useEffect, useState } from 'react';
import { useQueryUpdate } from '@/shared/lib/useQueryUpdate';
import { Toast } from '@/shared/ui/Toast';
import { SPACE_FAILED_EVENT, VIEW_COOKIE, type HomeView } from '../model/view';

const SPACE_FAILED = 'Space 보기를 불러오지 못했어요. List로 보여 드려요.';

/** 고른 보기를 기억한다 (첫 방문은 List, 그다음부터 마지막 보기. screens/03-space.md) */
function rememberView(view: HomeView) {
  document.cookie = `${VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}

/** 보기 전환 [List | Space]. 기간·그룹·검색어는 그대로 둔다 */
export function ViewSwitch({ view }: { view: HomeView }) {
  const update = useQueryUpdate();
  const [toast, setToast] = useState<string | null>(null);
  const clear = useCallback(() => setToast(null), []);

  // Space가 열리지 못하면(WebGL 없음 등) List로 돌아오고 안내한다
  useEffect(() => {
    const failed = () => {
      rememberView('list');
      update({ view: 'list' });
      setToast(SPACE_FAILED);
    };
    window.addEventListener(SPACE_FAILED_EVENT, failed);
    return () => window.removeEventListener(SPACE_FAILED_EVENT, failed);
  }, [update]);

  const choose = (v: HomeView) => {
    if (v === view) return;
    rememberView(v);
    update({ view: v });
  };
  const btn = (on: boolean) =>
    `h-8 flex-1 rounded-full px-1.5 text-small whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 ${on ? 'bg-switch-on' : 'hover:bg-hover'}`;
  return (
    <div
      role="radiogroup"
      aria-label="보기 방식"
      className="flex h-10 gap-0.5 rounded-full border border-card-line bg-field p-[3px]"
    >
      <button
        type="button"
        role="radio"
        aria-checked={view === 'list'}
        onClick={() => choose('list')}
        className={btn(view === 'list')}
      >
        List
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={view === 'space'}
        onClick={() => choose('space')}
        className={btn(view === 'space')}
      >
        Space
      </button>
      <Toast message={toast} onDone={clear} />
    </div>
  );
}
