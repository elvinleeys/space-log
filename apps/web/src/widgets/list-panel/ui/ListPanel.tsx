'use client';

import {
  House,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { GroupDot, type GroupSummary } from '@/entities/group';
import { LogoutButton } from '@/features/logout';
import { ViewSwitch } from '@/features/switch-view';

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
  /** 1100px 이상: 접힌 세로 줄 */
  collapsed: boolean;
  onToggle: () => void;
  /** 1100px 미만: 왼쪽에서 열리는 사이드바 */
  drawerOpen: boolean;
  onDrawerClose: () => void;
}) {
  const params = useSearchParams();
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
        className={`flex flex-col gap-2 border border-line bg-float p-4 backdrop-blur-[20px] backdrop-saturate-180 wide:fixed wide:top-6 wide:bottom-6 wide:left-6 wide:z-30 wide:w-[300px] wide:rounded-window ${collapsed ? 'wide:hidden' : ''} max-wide:fixed max-wide:inset-y-0 max-wide:left-0 max-wide:z-50 max-wide:w-[335px] max-wide:max-w-[86vw] max-wide:rounded-r-window max-wide:transition-transform max-wide:duration-200 ${drawerOpen ? '' : 'max-wide:invisible max-wide:-translate-x-full'}`}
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
        <ViewSwitch />
        <div className="my-1 h-px bg-line" />

        <nav
          aria-label="그룹 바로가기"
          className="-mx-4 -mb-4 flex min-h-0 flex-1 [scrollbar-width:none] flex-col gap-2 overflow-y-auto px-4 pb-4"
        >
          <div className="flex h-10 flex-none items-center gap-2 px-2 text-caption">
            <span className="flex-1">그룹 바로가기</span>
            <span className="font-semibold tabular-nums">{shown.length}</span>
          </div>
          <ul className="flex flex-col gap-0.5 pb-1 pl-2">
            <li className="mb-1">
              <button
                type="button"
                disabled
                title="새 그룹은 준비 중이에요"
                className="flex h-10 w-full items-center gap-2 rounded-[11px] border border-dashed border-field-line px-2 text-caption disabled:opacity-60"
              >
                <Plus aria-hidden="true" className="size-3.5 opacity-85" />새
                그룹
              </button>
            </li>
            <li>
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
      </aside>
    </>
  );
}
