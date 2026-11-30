'use client';

import { Clock, House, PanelLeftOpen, Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { GroupSummary } from '@/entities/group';
import type { HomeView } from '@/features/switch-view';
import { ListPanel, type PanelAccount } from '@/widgets/list-panel';
import { FOCUS_SEARCH_EVENT } from '../lib/homeEvents';

const topBtn = (on = false) =>
  `grid size-9 place-items-center rounded-full text-fg transition-transform duration-200 ease-press active:scale-95 ${on ? 'bg-secondary' : 'hover:bg-hover'}`;

/**
 * 홈 틀. 1100px 이상: 목록 창이 왼쪽에 떠 있고 검색창·기간 바가 위 한 줄.
 * 1100px 미만: 상단바(목록 열기 · 홈 · 기간 · 검색)로 사이드바·기간 바·검색창을 연다 (시안 모바일, 화면정의서 F-25)
 */
export function HomeShell({
  account,
  groups,
  total,
  noRecords,
  view,
  panelOpen,
  detailOpen = false,
  binCount = 0,
  binOpen = false,
  search,
  period,
  notice,
  children,
}: {
  account: PanelAccount;
  groups: GroupSummary[];
  total: number;
  /** 기록이 하나도 없음 (N1·N3) */
  noRecords: boolean;
  view: HomeView;
  /** Space에서 그룹 창이 열림: 기간 바·검색을 숨기고 목록 창은 흐리게, 1280px 미만이면 접는다 */
  panelOpen: boolean;
  /** Space에서 기록 상세가 열림: 상세 창이 목록 창 자리까지 넓어지므로 목록 창을 숨긴다 (시안) */
  detailOpen?: boolean;
  /** 목록 창 휴지통 줄의 개수 · 휴지통이 열려 있는지 */
  binCount?: number;
  binOpen?: boolean;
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
  const space = view === 'space';

  // 챗봇 '검색창으로 가기': 1100px 미만은 상단바 검색칸을 열고, 검색창에 초점
  useEffect(() => {
    const go = () => {
      if (window.matchMedia('(max-width: 1099px)').matches) setOpen('search');
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLInputElement>('[data-guide="search"] input')
          ?.focus(),
      );
    };
    window.addEventListener(FOCUS_SEARCH_EVENT, go);
    return () => window.removeEventListener(FOCUS_SEARCH_EVENT, go);
  }, []);

  // 1280px 미만에서 그룹 창이 열리면 목록 창을 접고, 닫으면 되돌린다 (tokens.md 7절)
  const autoFolded = useRef(false);
  useEffect(() => {
    if (
      panelOpen &&
      !collapsed &&
      window.matchMedia('(max-width: 1279px)').matches
    ) {
      autoFolded.current = true;
      setCollapsed(true);
    } else if (!panelOpen && autoFolded.current) {
      autoFolded.current = false;
      setCollapsed(false);
    }
    // 접힘 상태를 사용자가 바꿀 때는 다시 실행하지 않는다
  }, [panelOpen]);

  return (
    // 목록 창을 접어도 본문은 움직이지 않는다 (시안과 같음)
    <div
      data-drawer={drawer || undefined}
      // Space는 화면 전체가 우주라 틀이 위쪽 줄만 차지하게 해서 아래 캔버스를 누를 수 있게 둔다
      className={`group/shell flex flex-col gap-6 px-4 pt-[max(22px,env(safe-area-inset-top))] wide:pt-6 wide:pr-6 wide:pl-[348px] ${space ? '' : 'pb-24 max-wide:h-dvh max-wide:overflow-hidden wide:pb-[92px]'}`}
    >
      <div className={`contents ${space && detailOpen ? 'wide:hidden' : ''}`}>
        <ListPanel
          account={account}
          groups={groups}
          total={total}
          noRecords={noRecords}
          view={view}
          binCount={binCount}
          binOpen={binOpen}
          dimmed={panelOpen}
          collapsed={collapsed}
          onToggle={() => setCollapsed((v) => !v)}
          drawerOpen={drawer}
          onDrawerClose={() => setDrawer(false)}
        />
      </div>
      <main
        className={`relative flex min-w-0 flex-col gap-6 ${space ? '' : 'max-wide:min-h-0 max-wide:flex-1 wide:min-h-[calc(100dvh-116px)]'}`}
      >
        <nav
          aria-label="상단바"
          className="relative z-20 flex gap-1 wide:hidden"
        >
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
          className={`relative z-20 flex gap-3 max-wide:flex-col ${open ? '' : 'max-wide:hidden'} ${panelOpen ? 'hidden' : ''} max-wide:-mt-3`}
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
          <div className="relative z-30 max-wide:-mt-3 wide:absolute wide:top-[70px] wide:right-0 wide:w-[465px]">
            {notice}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
