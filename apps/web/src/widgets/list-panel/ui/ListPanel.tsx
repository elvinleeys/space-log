'use client';

import {
  ChevronDown,
  House,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { GroupDot, type GroupSummary } from '@/entities/group';
import { LogoutButton } from '@/features/logout';
import { NewGroupForm } from '@/features/manage-group';
import { ViewSwitch, type HomeView } from '@/features/switch-view';
import { Toast } from '@/shared/ui/Toast';

// Space 비행 안내 (시안 flyTips)
const FLY_TIPS = [
  ['← ↑ ↓ →', '앞뒤 · 좌우로 날기'],
  ['Space / Shift', '위로 · 아래로'],
  ['드래그', '시점 돌리기'],
  ['휠', '앞뒤로 다가가기'],
  ['E', '가까운 그룹에 착륙'],
] as const;

const iconBtn =
  'grid size-9 flex-none place-items-center rounded-full transition-transform duration-200 ease-press hover:bg-hover active:scale-95';

/**
 * 목록 창 (시안 '스페이스 홈 카드'): 로고·접기, 계정, [List | Space], 그룹 바로가기.
 * 1100px 이상은 왼쪽에 떠 있고 접으면 62px 세로 줄, 1100px 미만은 상단바에서 여는 사이드바 (화면정의서 F-25)
 */
export function ListPanel({
  userName,
  groups,
  total,
  noRecords,
  view,
  dimmed,
  collapsed,
  onToggle,
  drawerOpen,
  onDrawerClose,
}: {
  userName: string;
  groups: GroupSummary[];
  /** 지금 기간 안의 전체 기록 수 */
  total: number;
  /** 기록이 하나도 없으면 '분류 안 된 기록'을 숨긴다 (N1·N3) */
  noRecords: boolean;
  view: HomeView;
  /** Space에서 그룹 창이 열리면 50%로 흐리게 (마우스를 올리면 100%) */
  dimmed: boolean;
  /** 1100px 이상: 접힌 세로 줄 */
  collapsed: boolean;
  onToggle: () => void;
  /** 1100px 미만: 왼쪽에서 열리는 사이드바 */
  drawerOpen: boolean;
  onDrawerClose: () => void;
}) {
  const params = useSearchParams();
  const [newOpen, setNewOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const shown = noRecords ? groups.filter((g) => !g.is_default) : groups;
  const selected = params.get('group');
  // 검색 중이면 숫자 대신 'n개 일치' (screens/03-space.md)
  const countText = (n: number) => (params.get('q') ? `${n}개 일치` : n);
  // 그룹을 바꿔도 기간·검색어·보기는 그대로 둔다
  const hrefFor = (groupId: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (groupId) next.set('group', groupId);
    else next.delete('group');
    const qs = next.toString();
    return qs ? `/?${qs}` : '/';
  };
  const row = (on: boolean) =>
    `flex h-9 items-center gap-2.5 rounded-row px-2 no-underline text-fg ${on ? 'bg-selected' : 'hover:bg-hover'}`;

  return (
    <>
      {/* 접힌 세로 줄: 펼치기 + 홈. 본문은 제자리에 둔다 */}
      {collapsed && (
        <aside className="fixed top-6 left-6 z-30 flex w-[62px] flex-col items-center gap-3 rounded-window border border-line bg-float pt-3 pb-5 opacity-50 backdrop-blur-[20px] backdrop-saturate-180 transition-opacity duration-200 hover:opacity-100 max-wide:hidden">
          <button
            type="button"
            onClick={onToggle}
            aria-label="목록 펼치기"
            title="목록 펼치기"
            className={iconBtn}
          >
            <PanelLeftOpen aria-hidden="true" className="size-4 opacity-80" />
          </button>
          <Link
            href="/"
            aria-label="홈으로 돌아가기"
            title="홈으로 돌아가기"
            className={`${iconBtn} text-fg`}
          >
            <House aria-hidden="true" className="size-4 opacity-80" />
          </Link>
        </aside>
      )}

      {/* 사이드바 뒤 덮개: 누르면 닫는다 */}
      {drawerOpen && (
        <button
          type="button"
          aria-label="목록 닫기"
          onClick={onDrawerClose}
          className="fixed inset-0 z-40 bg-[rgba(0,0,0,0.5)] wide:hidden"
        />
      )}

      <aside
        className={`flex flex-col gap-2 border border-line bg-float p-4 transition-opacity duration-200 ${dimmed ? 'wide:opacity-50 wide:hover:opacity-100' : ''} backdrop-blur-[20px] backdrop-saturate-180 wide:fixed wide:top-6 wide:bottom-6 wide:left-6 wide:z-30 wide:w-[300px] wide:rounded-window ${collapsed ? 'wide:hidden' : ''} max-wide:fixed max-wide:inset-y-0 max-wide:left-0 max-wide:z-50 max-wide:w-[335px] max-wide:max-w-[86vw] max-wide:rounded-r-window max-wide:transition-transform max-wide:duration-200 ${drawerOpen ? '' : 'max-wide:invisible max-wide:-translate-x-full'}`}
      >
        <div className="flex items-center gap-1 pb-1 max-wide:pt-safe">
          <span className="flex h-9 flex-1 items-center px-2 text-logo font-semibold tracking-[0.18em]">
            SPACELOG
          </span>
          <button
            type="button"
            onClick={onToggle}
            aria-label="목록 창 접기"
            title="목록 창 접기"
            className={`${iconBtn} max-wide:hidden`}
          >
            <PanelLeftClose aria-hidden="true" className="size-4 opacity-80" />
          </button>
          <button
            type="button"
            onClick={onDrawerClose}
            aria-label="목록 닫기"
            title="목록 닫기"
            className={`${iconBtn} wide:hidden`}
          >
            <PanelLeftClose aria-hidden="true" className="size-4 opacity-80" />
          </button>
        </div>
        <div className="flex items-center gap-2 pb-1 pl-2">
          <span className="min-w-0 flex-1 truncate text-caption">
            {userName}
          </span>
          <LogoutButton />
          <button
            type="button"
            disabled
            aria-label="설정"
            title="설정은 준비 중이에요"
            className="grid size-8 flex-none place-items-center rounded-full border border-card-line disabled:opacity-50"
          >
            <Settings aria-hidden="true" className="size-3.5" />
          </button>
        </div>
        <ViewSwitch view={view} />
        <div className="my-1 h-px bg-line" />

        <nav
          ref={navRef}
          aria-label="그룹 바로가기"
          // Space는 아래에 비행 안내가 붙어 그룹 목록 칸이 그만큼 줄어든다 (안내가 목록을 덮지 않게 아래로 넘치지 않는다)
          className={`-mx-4 flex min-h-0 flex-1 [scrollbar-width:none] flex-col gap-2 overflow-y-auto px-4 ${view === 'space' ? 'wide:pb-1' : ''} ${view === 'space' ? 'max-wide:-mb-4 max-wide:pb-4' : '-mb-4 pb-4'}`}
        >
          <div className="flex h-10 flex-none items-center gap-2 px-2 text-caption">
            <span className="flex-1">그룹 바로가기</span>
            <span className="font-semibold tabular-nums">{shown.length}</span>
          </div>
          <ul className="flex flex-col gap-0.5 pb-1 pl-2">
            <li className="mb-1">
              <button
                type="button"
                aria-expanded={newOpen}
                onClick={() => setNewOpen((v) => !v)}
                className="flex h-10 w-full items-center gap-2 rounded-[11px] border border-dashed border-field-line px-2 text-caption hover:bg-hover"
              >
                <Plus aria-hidden="true" className="size-3.5 opacity-85" />새
                그룹
              </button>
            </li>
            {/* 새 그룹 만들기: '+ 새 그룹' 바로 아래에 열린다 (시안) */}
            {newOpen && (
              <li>
                <NewGroupForm
                  onClose={() => setNewOpen(false)}
                  onDone={(m) => setToast(m)}
                />
              </li>
            )}
            {/* Space에는 '전체 보기' 줄이 없다 (행성을 누르면 그 그룹으로 날아간다) */}
            <li className={view === 'space' ? 'hidden' : ''}>
              <Link
                href={hrefFor(null)}
                onClick={onDrawerClose}
                aria-current={!selected || undefined}
                className={row(!selected)}
              >
                <GroupDot color="gray" isDefault />
                <span className="min-w-0 flex-1 truncate text-caption">
                  전체 보기
                </span>
                <span className="text-small tabular-nums">
                  {countText(total)}
                </span>
              </Link>
            </li>
            {shown.map((g) => {
              const on = selected === g.group_id;
              return (
                <li key={g.group_id}>
                  <Link
                    href={hrefFor(g.group_id)}
                    onClick={onDrawerClose}
                    aria-current={on || undefined}
                    className={row(on)}
                  >
                    <GroupDot color={g.color} isDefault={g.is_default} />
                    <span
                      className={`min-w-0 flex-1 truncate text-caption ${g.count ? '' : 'text-fg-faint'}`}
                    >
                      {g.name}
                    </span>
                    <span
                      className={`text-small tabular-nums ${g.count ? '' : 'text-fg-faint'}`}
                    >
                      {countText(g.count)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {/* 기록은 있는데 이 기간에 없을 때 (시안 목록 창) */}
          {total === 0 && !noRecords && !params.get('q') && (
            <p className="px-2 py-4 text-caption text-fg-muted">
              이 기간에 넣은 기록이 없어요.
            </p>
          )}
        </nav>
        {view === 'space' && (
          <>
            <div
              aria-hidden="true"
              className="my-1 h-px flex-none bg-line max-wide:hidden"
            />
            <details
              className="group/guide flex-none max-wide:hidden"
              // 안내가 펼쳐지면 그룹 목록 칸이 줄어드니 목록 끝을 안내 바로 위에 붙여 위로 밀려 올라가 보이게 한다 (시안)
              onToggle={(e) => {
                if (e.currentTarget.open)
                  requestAnimationFrame(() => {
                    const n = navRef.current;
                    if (n) n.scrollTop = n.scrollHeight;
                  });
              }}
            >
              <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-[11px] px-2 hover:bg-hover">
                <span className="flex-1 text-caption">
                  처음이라면 이렇게 날아요
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="size-3.5 opacity-60 transition-transform duration-200 group-open/guide:rotate-180"
                />
              </summary>
              {/* 키 칸 + 설명 (시안 flyTips) */}
              <dl className="flex flex-col gap-1.5 px-2 pb-1">
                {FLY_TIPS.map(([k, d]) => (
                  <div key={k} className="flex items-center gap-2.5">
                    <dt className="flex h-6 min-w-[84px] flex-none items-center justify-center rounded-[6px] border border-[rgba(255,255,255,0.2)] px-2 text-tiny whitespace-nowrap">
                      {k}
                    </dt>
                    <dd className="text-caption text-fg-muted">{d}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </>
        )}
      </aside>
      <Toast message={toast} onDone={clearToast} />
    </>
  );
}
