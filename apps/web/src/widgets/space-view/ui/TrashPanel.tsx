'use client';

import { Check, ChevronRight, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { groupAccent } from '@/entities/group';
import {
  kindIcon,
  trashedByLabel,
  trashLeft,
  trashLeftLabel,
  type TrashItem,
} from '@/entities/record';
import { purgeRecords, restoreTrash } from '@/features/delete-records';
import { useQueryUpdate } from '@/shared/lib/useQueryUpdate';
import { Toast } from '@/shared/ui/Toast';

const pillBase =
  'flex h-10 flex-none items-center gap-1.5 rounded-full border px-3.5 text-caption whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 disabled:opacity-60';
const pill = `${pillBase} border-card-line hover:bg-hover`;

/**
 * Space 휴지통 창 (이미지 bin_click·bin_check·bin_delete·bin_empty). 행성이 없어 날아가지 않고 그룹 창 자리에 연다.
 * 그룹 색이 없어 기본 회색. 기간 탭 자리에 30일 안내, 줄 둘째 줄은 지운 곳 · 남은 기간.
 * 고르면 아래 줄이 [되살리기] [완전 삭제] n개 선택 선택 해제, 완전 삭제는 한 번 더 누르면 빨간 'n개 완전히 지우기'
 */
export function TrashPanel({ items }: { items: TrashItem[] }) {
  const update = useQueryUpdate();
  const params = useSearchParams();
  const openRecord = params.get('record');
  const detailHref = (id: string) => {
    const next = new URLSearchParams(params.toString());
    next.set('record', id);
    next.delete('from');
    return `/?${next.toString()}`;
  };
  const accent = groupAccent(null, true);
  const [checked, setChecked] = useState<string[]>([]);
  const [armed, setArmed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const [pending, start] = useTransition();

  const close = useCallback(
    () => update({ bin: null, record: null, from: null }),
    [update],
  );
  // Esc로 닫기 (상세가 열려 있으면 상세가 먼저 받는다)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !openRecord) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close, openRecord]);

  const toggle = (id: string) => {
    setArmed(false);
    setChecked((v) =>
      v.includes(id) ? v.filter((x) => x !== id) : [...v, id],
    );
  };
  const clearChecks = () => {
    setChecked([]);
    setArmed(false);
  };
  const restore = () =>
    start(async () => {
      const res = await restoreTrash(checked);
      setToast(res.message);
      if (res.ok) clearChecks();
    });
  const purge = () => {
    if (!armed) return setArmed(true);
    start(async () => {
      const res = await purgeRecords(checked);
      setToast(res.ok ? '완전히 지웠어요' : res.message);
      if (res.ok) clearChecks();
      else setArmed(false);
    });
  };

  return (
    <section
      aria-label="휴지통"
      className="fixed top-6 right-6 bottom-4 z-40 flex w-[464px] flex-col overflow-hidden rounded-window border border-card-divider bg-[rgba(30,30,32,0.9)] backdrop-blur-[20px] backdrop-saturate-180 max-compact:inset-x-0 max-compact:top-[72px] max-compact:bottom-0 max-compact:w-auto max-compact:rounded-b-none"
    >
      <header className="flex flex-none items-center gap-3 border-b border-line px-5 pt-5 pb-4">
        <span className="grid size-9 flex-none place-items-center rounded-full bg-tile">
          <Trash2 aria-hidden="true" className="size-4 opacity-85" />
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <h2 className="truncate text-tagline font-semibold">휴지통</h2>
          <span
            className={`flex h-[22px] flex-none items-center rounded-full bg-tile px-2 text-tiny tabular-nums ${accent.text}`}
          >
            기록 {items.length}
          </span>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="휴지통 닫기"
          title="닫기 (Esc)"
          className="grid size-8 flex-none place-items-center rounded-full transition-transform duration-200 ease-press hover:bg-hover active:scale-95"
        >
          <X aria-hidden="true" className="size-3.5 opacity-80" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        <p className="mt-1 px-2 pt-2 text-caption text-pretty break-keep">
          지운 기록은 30일 동안 남아요. 기간이 지나면 완전히 지워져요.
        </p>
        <div className="flex items-baseline gap-2 px-2 pt-2.5 pb-1.5">
          <span className="text-caption font-semibold">지운 기록</span>
          <span className="text-tiny text-fg-muted">{items.length}개</span>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center break-keep">
            <span className="text-body-lg font-semibold">
              휴지통이 비어 있어요
            </span>
            <span className="text-caption text-fg-muted">
              지운 기록은 여기서 30일 동안 되살릴 수 있어요.
            </span>
          </div>
        ) : (
          <ul className="flex flex-col">
            {items.map((x) => {
              const on = checked.includes(x.record_id);
              const Icon = kindIcon(x);
              const today = trashLeft(x.trashed_at).today;
              return (
                <li
                  key={x.record_id}
                  className={`flex items-center gap-3 rounded-[11px] p-2 ${on || openRecord === x.record_id ? 'bg-card' : ''}`}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    aria-label={`${x.title} 선택`}
                    onClick={() => toggle(x.record_id)}
                    className={`grid size-[22px] flex-none place-items-center rounded-[5px] ${on ? 'border-2 border-accent bg-accent' : 'border-[1.5px] border-[rgba(255,255,255,0.3)]'}`}
                  >
                    {on && (
                      <Check
                        aria-hidden="true"
                        className="size-3.5 text-fg"
                        strokeWidth={3}
                      />
                    )}
                  </button>
                  <Link
                    href={detailHref(x.record_id)}
                    scroll={false}
                    aria-current={openRecord === x.record_id || undefined}
                    className="flex min-w-0 flex-1 items-center gap-3 text-fg no-underline"
                  >
                    <span
                      className={`grid size-11 flex-none place-items-center rounded-[11px] ${accent.tile}`}
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-[18px] opacity-85"
                      />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                      <span className="truncate text-caption font-semibold">
                        {x.title}
                      </span>
                      <span className="truncate text-tiny text-fg-muted">
                        {trashedByLabel(x.trashed_by)} ·{' '}
                        <span className={today ? 'text-danger' : ''}>
                          {trashLeftLabel(x.trashed_at)}
                        </span>
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-3.5 flex-none opacity-40"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <footer className="relative flex min-h-[69px] flex-none flex-wrap items-center gap-2 border-t border-line px-4 py-3.5">
        {checked.length > 0 && (
          <>
            <button
              type="button"
              onClick={restore}
              disabled={pending}
              className={pill}
            >
              되살리기
            </button>
            <button
              type="button"
              onClick={purge}
              disabled={pending}
              className={
                armed
                  ? `${pillBase} border-danger bg-danger font-semibold text-fg`
                  : `${pill} text-danger`
              }
            >
              {armed ? `${checked.length}개 완전히 지우기` : '완전 삭제'}
            </button>
            <span className="text-caption font-semibold whitespace-nowrap">
              {checked.length}개 선택
            </span>
            <button
              type="button"
              onClick={clearChecks}
              className="p-2 text-caption text-fg-muted"
            >
              선택 해제
            </button>
          </>
        )}
      </footer>
      <Toast message={toast} onDone={clearToast} />
    </section>
  );
}
