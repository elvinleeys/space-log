'use client';

import {
  ChevronDown,
  Download,
  Ellipsis,
  House,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react';
import { Logo } from '@space-log/ui';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { GroupDot, PlanetThumb, type GroupSummary } from '@/entities/group';
import { AiConnectRow } from '@/features/connect-ai';
import { InstallButton } from '@/features/install-desktop';
import { GoogleLinkRow, type GoogleLinkState } from '@/features/link-google';
import { LogoutButton } from '@/features/logout';
import {
  GroupMenu,
  GroupRemoveDialog,
  NewGroupForm,
  removeGroup,
  updateGroup,
  type GroupSheet,
} from '@/features/manage-group';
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

/** 목록 창의 이름과 계정 영역에 쓰는 정보 */
export interface PanelAccount {
  name: string;
  email: string;
  google: GoogleLinkState;
}

// Google 창에서 돌아왔을 때 주소에 붙어 오는 결과 (?google=)
const GOOGLE_TOAST: Record<string, string> = {
  linked: 'Google 계정을 연동했어요',
  failed: 'Google 연동에 실패했어요',
  exists: '이미 다른 Spacelog 계정에서 쓰는 Google 계정이에요',
};

const iconBtn =
  'grid size-9 flex-none place-items-center rounded-full transition-transform duration-200 ease-press hover:bg-hover active:scale-95';

/**
 * 목록 창 (시안 '스페이스 홈 카드'): 로고·접기, 계정, [List | Space], 그룹 바로가기.
 * 1100px 이상은 왼쪽에 떠 있고 접으면 62px 세로 줄, 1100px 미만은 상단바에서 여는 사이드바 (화면정의서 F-25)
 */
export function ListPanel({
  account,
  groups,
  total,
  noRecords,
  view,
  binCount = 0,
  binOpen = false,
  dimmed,
  collapsed,
  onToggle,
  drawerOpen,
  onDrawerClose,
}: {
  account: PanelAccount;
  groups: GroupSummary[];
  /** 지금 기간 안의 전체 기록 수 */
  total: number;
  /** 기록이 하나도 없으면 '분류 안 된 기록'을 숨긴다 (N1·N3) */
  noRecords: boolean;
  view: HomeView;
  /** 휴지통 기록 수 · 휴지통이 열려 있는지 (그룹 목록 맨 끝 줄) */
  binCount?: number;
  binOpen?: boolean;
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
  const router = useRouter();
  const [newOpen, setNewOpen] = useState(false);
  // 그룹 행 메뉴(…): 그룹 수정은 행이 이름 입력칸으로, 합치기·삭제(기록 있음)는 가운데 확인 창으로 (시안). 한 번에 한 그룹만
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [delArm, setDelArm] = useState(false);
  const [ren, setRen] = useState<{ id: string; value: string } | null>(null);
  // Enter 뒤 칸이 사라지며 오는 blur, Esc 뒤 blur가 다시 저장하지 않게 한 번만 처리한다
  const renDone = useRef(false);
  const [dialog, setDialog] = useState<{
    id: string;
    kind: 'merge' | 'delete';
  } | null>(null);
  const dialogGroup = dialog && groups.find((x) => x.group_id === dialog.id);
  const navRef = useRef<HTMLElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  // 설정 버튼으로 펼치는 계정 영역 (screens/11-settings.md)
  const [accountOpen, setAccountOpen] = useState(false);
  const googleResult = params.get('google');
  useEffect(() => {
    if (!googleResult) return;
    const message = GOOGLE_TOAST[googleResult];
    if (message) {
      setToast(message);
      setAccountOpen(true);
    }
    // 새로 고쳐도 토스트가 다시 뜨지 않게 주소에서 지운다
    const next = new URLSearchParams(window.location.search);
    next.delete('google');
    const qs = next.toString();
    router.replace(qs ? `/?${qs}` : '/');
  }, [googleResult, router]);
  const shown = noRecords ? groups.filter((g) => !g.is_default) : groups;
  const selected = params.get('group');
  // 검색 중이면 숫자 대신 'n개 일치' (screens/03-space.md)
  const countText = (n: number) => (params.get('q') ? `${n}개 일치` : n);
  // 그룹을 바꿔도 기간·검색어·보기는 그대로 둔다
  const hrefFor = (groupId: string | null) => {
    const next = new URLSearchParams(params.toString());
    // 그룹을 바꾸면 열려 있던 기록 상세(와 돌아가기 띠)는 닫는다
    next.delete('record');
    next.delete('from');
    next.delete('bin');
    if (groupId) next.set('group', groupId);
    else next.delete('group');
    const qs = next.toString();
    return qs ? `/?${qs}` : '/';
  };
  // 휴지통 열기: 그룹·상세는 닫고 기간·검색어·보기는 그대로
  const binHref = (() => {
    const next = new URLSearchParams(params.toString());
    for (const k of ['record', 'from', 'group']) next.delete(k);
    next.set('bin', '1');
    return `/?${next.toString()}`;
  })();
  // 보고 있던 그룹이 없어지면 기록을 옮긴 그룹 또는 전체 보기로
  const leave = (groupId: string, next: string | null) => {
    if (selected === groupId) router.replace(hrefFor(next));
  };
  const openMenu = (id: string | null) => {
    setMenuFor(id);
    setDelArm(false);
    setRen(null);
  };
  const pick = (
    g: GroupSummary,
    sheet: Exclude<GroupSheet, 'mergeConfirm'>,
  ) => {
    if (sheet === 'edit') {
      setMenuFor(null);
      renDone.current = false;
      return setRen({ id: g.group_id, value: g.name });
    }
    if (sheet === 'mergePick') {
      setMenuFor(null);
      if (!groups.some((o) => o.group_id !== g.group_id && !o.is_default))
        return setToast('합칠 다른 그룹이 없어요');
      return setDialog({ id: g.group_id, kind: 'merge' });
    }
    if (g.total > 0) {
      setMenuFor(null);
      return setDialog({ id: g.group_id, kind: 'delete' });
    }
    // 빈 그룹은 메뉴의 '그룹 삭제'를 한 번 더 눌러 지운다
    if (!delArm) return setDelArm(true);
    openMenu(null);
    void removeGroup(g.group_id).then((res) => {
      if (!res.ok) return setToast(res.message);
      setToast(`‘${g.name}’ 그룹을 삭제했어요`);
      leave(g.group_id, null);
    });
  };
  // Enter·칸 밖 클릭이면 저장, Esc면 취소 (F-05 이름 바꾸기)
  const saveRename = (g: GroupSummary) => {
    if (!ren || renDone.current) return;
    renDone.current = true;
    const name = ren.value.trim();
    setRen(null);
    if (!name || name === g.name) return;
    void updateGroup(g.group_id, { name }).then((res) =>
      setToast(res.ok ? '이름을 바꿨어요' : res.message),
    );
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
          <Link
            href="/"
            onClick={onDrawerClose}
            aria-label="홈으로 돌아가기"
            title="홈으로 돌아가기"
            className="flex h-9 flex-1 items-center rounded-row px-2 hover:bg-hover"
          >
            <Logo className="h-7 w-auto" />
          </Link>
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
            {account.name}
          </span>
          <LogoutButton />
          <button
            type="button"
            aria-label="설정"
            title="설정"
            aria-expanded={accountOpen}
            onClick={() => setAccountOpen((v) => !v)}
            className={`grid size-8 flex-none place-items-center rounded-full border border-card-line transition-transform duration-200 ease-press active:scale-95 ${accountOpen ? 'bg-secondary' : 'hover:bg-hover'}`}
          >
            <Settings aria-hidden="true" className="size-3.5" />
          </button>
        </div>
        {accountOpen && (
          <section
            aria-label="계정"
            className="flex flex-none flex-col gap-3 rounded-[14px] border border-card-line p-3"
          >
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-semibold">{account.name}</span>
              <span
                title={account.email}
                className="truncate text-caption text-fg-muted"
              >
                {account.email}
              </span>
            </div>
            {account.google !== 'hidden' && (
              <>
                <div className="h-px bg-line" />
                <GoogleLinkRow
                  linked={account.google === 'linked'}
                  onToast={setToast}
                />
              </>
            )}
            <div className="h-px bg-line" />
            <AiConnectRow />
            <div className="h-px bg-line" />
            <div className="flex items-center gap-2">
              <span className="grid size-8 flex-none place-items-center rounded-full bg-card-2">
                <Download aria-hidden="true" className="size-4" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-caption font-semibold">수집앱</span>
                <span className="text-small text-pretty break-keep text-fg-muted">
                  바탕화면에서 바로 저장해요
                </span>
              </span>
              <InstallButton className="h-8 flex-none rounded-full bg-secondary px-3 text-small font-semibold whitespace-nowrap transition-transform duration-200 ease-press active:scale-95">
                설치하기
              </InstallButton>
            </div>
          </section>
        )}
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
                aria-current={(!selected && !binOpen) || undefined}
                className={row(!selected && !binOpen)}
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
              const open = menuFor === g.group_id;
              // '분류 안 된 기록'은 수정·합치기·삭제가 없어 … 메뉴를 두지 않는다 (List·Space 공통)
              const hasMenu = !g.is_default;
              const thumb =
                view === 'space' ? (
                  <PlanetThumb
                    shape={g.shape}
                    color={g.color}
                    isDefault={g.is_default}
                    className="size-5"
                  />
                ) : (
                  <GroupDot color={g.color} isDefault={g.is_default} />
                );
              return (
                <li key={g.group_id} className="flex flex-col gap-0.5">
                  {ren?.id === g.group_id ? (
                    <div className="flex h-9 items-center gap-2.5 rounded-row border border-[rgba(255,255,255,0.32)] bg-field px-2">
                      {thumb}
                      <input
                        autoFocus
                        onFocus={(e) => e.currentTarget.select()}
                        value={ren.value}
                        maxLength={30}
                        aria-label="그룹 이름"
                        onChange={(e) =>
                          setRen({ id: g.group_id, value: e.target.value })
                        }
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Enter' && !e.nativeEvent.isComposing)
                            saveRename(g);
                          if (e.key === 'Escape') {
                            renDone.current = true;
                            setRen(null);
                          }
                        }}
                        onBlur={() => saveRename(g)}
                        className="h-full min-w-0 flex-1 bg-transparent text-caption outline-none"
                      />
                    </div>
                  ) : (
                    <div
                      className={`flex h-9 items-center rounded-row ${on || open ? 'bg-selected' : 'hover:bg-hover'}`}
                    >
                      <Link
                        href={hrefFor(g.group_id)}
                        onClick={onDrawerClose}
                        aria-current={on || undefined}
                        className="flex h-full min-w-0 flex-1 items-center gap-2.5 pl-2 text-fg no-underline"
                      >
                        {thumb}
                        <span
                          className={`min-w-0 flex-1 truncate text-caption ${g.count ? '' : 'text-fg-faint'}`}
                        >
                          {g.name}
                        </span>
                      </Link>
                      {/* 숫자와 … 버튼이 같은 칸에 겹친다. 숫자는 모든 행에서 오른쪽 8px에 맞춘다 (시안 min-width 20px, 오른쪽 정렬).
                          숫자에 마우스를 올리거나 키보드로 오면 …, 1100px 미만은 늘 … */}
                      <span className="group/num grid flex-none justify-items-end">
                        <span
                          className={`col-start-1 row-start-1 min-w-5 self-center pr-2 pl-2.5 text-right text-small tabular-nums ${g.count ? '' : 'text-fg-faint'} ${hasMenu ? `group-hover/num:invisible group-has-[:focus-visible]/num:invisible max-wide:invisible ${open ? 'invisible' : ''}` : ''}`}
                        >
                          {countText(g.count)}
                        </span>
                        {hasMenu && (
                          <button
                            type="button"
                            aria-label={`${g.name} 그룹 편집`}
                            aria-haspopup="menu"
                            aria-expanded={open}
                            onClick={() => openMenu(open ? null : g.group_id)}
                            className={`col-start-1 row-start-1 mr-0.5 grid size-8 place-items-center rounded-[8px] group-hover/num:opacity-100 hover:bg-[rgba(255,255,255,0.12)] focus-visible:opacity-100 max-wide:opacity-100 ${open ? 'opacity-100' : 'opacity-0'}`}
                          >
                            <Ellipsis aria-hidden="true" className="size-4" />
                          </button>
                        )}
                      </span>
                    </div>
                  )}
                  {open && (
                    <GroupMenu
                      className="mb-1 flex flex-col gap-0.5 rounded-[12px] border border-line-strong bg-card p-1"
                      deleteLabel={delArm ? '한 번 더 눌러 삭제' : undefined}
                      onPick={(sheet) => pick(g, sheet)}
                    />
                  )}
                </li>
              );
            })}
            {/* 휴지통: 그룹 목록 맨 끝, '분류 안 된 기록' 바로 아래. Space에서도 행성이 없어 날아가지 않고 창만 연다 (2026-12-01) */}
            <li>
              <Link
                href={binHref}
                onClick={onDrawerClose}
                aria-current={binOpen || undefined}
                className={row(binOpen)}
              >
                <Trash2
                  aria-hidden="true"
                  className={`mx-px size-3.5 flex-none ${binCount ? 'opacity-85' : 'text-fg-faint'}`}
                />
                <span
                  className={`min-w-0 flex-1 truncate text-caption ${binCount ? '' : 'text-fg-faint'}`}
                >
                  휴지통
                </span>
                <span
                  className={`min-w-5 text-right text-small tabular-nums ${binCount ? '' : 'text-fg-faint'}`}
                >
                  {binCount}
                </span>
              </Link>
            </li>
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
      {/* 목록 창은 backdrop-blur라 fixed 자식이 창 안에 갇히므로 창 밖에 띄운다 */}
      {dialog && dialogGroup && (
        <GroupRemoveDialog
          group={dialogGroup}
          groups={groups}
          total={dialogGroup.total}
          kind={dialog.kind}
          onClose={() => setDialog(null)}
          onDone={(m, next) => {
            setDialog(null);
            setToast(m);
            leave(dialogGroup.group_id, next);
          }}
          onError={setToast}
        />
      )}
      <Toast message={toast} onDone={clearToast} />
    </>
  );
}
