'use client';

import { Clock, House, PanelLeftOpen, Search } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import type { GroupSummary } from '@/entities/group';
import { ListPanel } from '@/widgets/list-panel';

const topBtn = (on = false) =>
  `grid size-9 place-items-center rounded-full text-fg transition-transform duration-200 ease-press active:scale-95 ${on ? 'bg-secondary' : 'hover:bg-hover'}`;

/**
 * 홈 틀. 1100px 이상: 목록 창이 왼쪽에 떠 있고 검색창·기간 바가 위 한 줄.
 * 1100px 미만: 상단바(목록 열기 · 홈 · 기간 · 검색)로 사이드바·기간 바·검색창을 연다 (시안 모바일, 화면정의서 F-25)
 */
export function HomeShell({
  userName,
  groups,
  total,
  noRecords,
  search,
  period,
  notice,
  children,
}: {
  userName: string;
  groups: GroupSummary[];
  total: number;
  /** 기록이 하나도 없음 (N1·N3) */
  noRecords: boolean;
  search: ReactNode;
  period: ReactNode;
  /** 기간 바 아래 왼쪽 끝 안내 (N7) */
  notice?: ReactNode;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  // 모바일 상단바에서 연 칸 (한 번에 하나)
  const [open, setOpen] = useState<'period' | 'search' | null>(null);
  const toggle = (k: 'period' | 'search') =>
    setOpen((v) => (v === k ? null : k));

  return (
    // 목록 창을 접어도 본문은 움직이지 않는다 (시안과 같음)
    <div
      data-drawer={drawer || undefined}
      className="group/shell flex flex-col gap-6 px-4 pt-[max(22px,env(safe-area-inset-top))] pb-24 max-wide:h-dvh max-wide:overflow-hidden wide:pt-6 wide:pr-6 wide:pb-[92px] wide:pl-[348px]"
    >
      <ListPanel
        userName={userName}
        groups={groups}
        total={total}
        noRecords={noRecords}
        collapsed={collapsed}
        onToggle={() => setCollapsed((v) => !v)}
        drawerOpen={drawer}
        onDrawerClose={() => setDrawer(false)}
      />
      <main className="relative flex min-w-0 flex-col gap-6 max-wide:min-h-0 max-wide:flex-1 wide:min-h-[calc(100dvh-116px)]">
        <nav aria-label="상단바" className="flex gap-1 wide:hidden">
          <button
            type="button"
            aria-label="목록 펼치기"
            onClick={() => setDrawer(true)}
            className={topBtn()}
          >
            <PanelLeftOpen aria-hidden="true" className="size-4 opacity-80" />
          </button>
          <Link href="/" aria-label="홈으로 돌아가기" className={topBtn()}>
            <House aria-hidden="true" className="size-4 opacity-80" />
          </Link>
          <button
            type="button"
            aria-label="기간 선택"
            aria-expanded={open === 'period'}
            onClick={() => toggle('period')}
            className={topBtn(open === 'period')}
          >
            <Clock aria-hidden="true" className="size-4 opacity-80" />
          </button>
          <button
            type="button"
            aria-label="기록 찾기"
            aria-expanded={open === 'search'}
            onClick={() => toggle('search')}
            className={topBtn(open === 'search')}
          >
            <Search aria-hidden="true" className="size-4 opacity-80" />
          </button>
        </nav>
        {/* 같은 검색창·기간 바를 한 번만 두고, 모바일에서는 상단바로 연 것만 보인다 */}
        <div
          className={`flex gap-3 max-wide:flex-col ${open ? '' : 'max-wide:hidden'} max-wide:-mt-3`}
        >
          <div
            className={`min-w-0 wide:flex wide:flex-1 ${open === 'search' ? '' : 'max-wide:hidden'}`}
          >
            {search}
          </div>
          <div className={open === 'period' ? '' : 'max-wide:hidden'}>
            {period}
          </div>
        </div>
        {/* 넓은 화면: 기간 바(오른쪽 465px) 아래 왼쪽 끝에 띄운다. 모바일: 상단바 아래 */}
        {notice && (
          <div className="z-30 max-wide:-mt-3 wide:absolute wide:top-[70px] wide:right-0 wide:w-[465px]">
            {notice}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
