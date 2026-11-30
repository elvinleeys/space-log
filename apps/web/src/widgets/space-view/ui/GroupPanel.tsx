'use client';

import {
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Pencil,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { groupAccent, PlanetThumb, type GroupSummary } from '@/entities/group';
import {
  AI_SAVED_LABEL,
  kindIcon,
  type RecordListItem,
} from '@/entities/record';
import { deleteRecords } from '@/features/delete-records';
import {
  GroupEditSheet,
  GroupMenu,
  updateGroup,
  type GroupSheet,
} from '@/features/manage-group';
import { moveRecords } from '@/features/move-records';
import { agoLabel, inPeriod, type Period } from '@/shared/lib/period';
import { Toast } from '@/shared/ui/Toast';

type PanelPeriod = Exclude<Period, 'custom'>;
const PERIODS: { key: PanelPeriod; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'today', label: '오늘' },
  { key: 'week', label: '이번 주' },
  { key: 'month', label: '이번 달' },
];
/** 그룹 수정 창에서 미리 보는 값 (Space 행성·그룹 창 썸네일에 바로 보인다) */
export type GroupPreview = { color: string; shape: string };

const pill =
  'flex h-10 flex-none items-center gap-1.5 rounded-full border border-card-line px-3.5 text-caption whitespace-nowrap transition-transform duration-200 ease-press hover:bg-hover active:scale-95';
const menuItem =
  'flex h-10 w-full items-center gap-2.5 rounded-[11px] px-3 text-left text-caption hover:bg-hover disabled:text-fg-disabled disabled:hover:bg-transparent';

type Sheet = Exclude<GroupSheet, 'mergeConfirm'> | null;

/**
 * 그룹 창 (시안 W02_PlanetPanel_v2, screens/04-planet-panel.md, 화면정의서 F-10).
 * 머리: 행성·이름·기록 n·이름 바꾸기. 기간 칩(개수, 처음은 홈 기간), 기록 목록(체크 → 그룹 이동·삭제), '그룹 편집'(수정·합치기·삭제).
 */
export function GroupPanel({
  group,
  groups,
  items,
  period,
  onClose,
  onPreview,
  onDone,
}: {
  group: GroupSummary;
  /** 그룹 이동·합치기 대상 */
  groups: GroupSummary[];
  /** 이 그룹의 기록 (기간과 상관없이 최근 200개) */
  items: RecordListItem[];
  /** 홈 기간 (처음 고른 칩) */
  period: Period;
  onClose: () => void;
  onPreview: (p: GroupPreview | null) => void;
  /** 그룹이 사라지거나 바뀐 뒤 안내 (패널이 닫혀도 보이게 부모가 띄운다). next: 이어서 착륙할 그룹 */
  onDone: (message: string, next?: string | null) => void;
}) {
  const accent = groupAccent(group.color, group.is_default);
  const unit = group.is_default ? '조각' : '기록';
  const [pp, setPp] = useState<PanelPeriod>(
    period === 'custom' ? 'all' : period,
  );
  const [checked, setChecked] = useState<string[]>([]);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(group.name);
  const [menu, setMenu] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [delArm, setDelArm] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  // 그룹 수정 중 미리 보기 (머리 썸네일에도 보인다)
  const [pv, setPv] = useState<GroupPreview | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const [pending, start] = useTransition();
  const renameRef = useRef<HTMLInputElement>(null);

  const params = useSearchParams();
  const openRecord = params.get('record');
  // 기록 줄을 누르면 그룹 창 왼쪽에 기록 상세 (화면정의서 F-11 C)
  const detailHref = (id: string) => {
    const next = new URLSearchParams(params.toString());
    next.set('record', id);
    next.delete('from');
    return `/?${next.toString()}`;
  };
  const others = groups.filter((g) => g.group_id !== group.group_id);
  const shown = items.filter((x) => inPeriod(x.created_at, pp));
  const empty = items.length === 0;
  const ppName = PERIODS.find((p) => p.key === pp)!.label;

  useEffect(() => {
    if (renaming) renameRef.current?.select();
  }, [renaming]);

  const run = (
    job: () => Promise<{ ok: boolean; message?: string }>,
    ok: () => void,
  ) =>
    start(async () => {
      const res = await job();
      if (res.ok) ok();
      else setToast(res.message ?? '잠시 후 다시 시도해 주세요');
    });

  const saveRename = () => {
    const n = draft.trim();
    if (!n || n === group.name) return setRenaming(false);
    run(
      () => updateGroup(group.group_id, { name: n }),
      () => {
        setRenaming(false);
        setToast('이름을 바꿨어요');
      },
    );
  };

  const preview = (p: GroupPreview | null) => {
    setPv(p);
    onPreview(p);
  };

  const toggle = (id: string) =>
    setChecked((v) =>
      v.includes(id) ? v.filter((x) => x !== id) : [...v, id],
    );
  const clearChecks = () => {
    setChecked([]);
    setDelArm(false);
    setMoveOpen(false);
  };

  return (
    <section
      aria-label={`${group.name} 그룹`}
      className="fixed top-6 right-6 bottom-4 z-40 flex w-[464px] flex-col overflow-hidden rounded-window border border-card-divider bg-[rgba(30,30,32,0.9)] backdrop-blur-[20px] backdrop-saturate-180 max-compact:inset-x-0 max-compact:top-[72px] max-compact:bottom-0 max-compact:w-auto max-compact:rounded-b-none"
    >
      <header className="flex flex-none items-center gap-3 border-b border-line px-5 pt-5 pb-4">
        <PlanetThumb
          shape={pv?.shape ?? group.shape}
          color={pv?.color ?? group.color}
          isDefault={group.is_default}
        />
        {renaming ? (
          <>
            <input
              ref={renameRef}
              value={draft}
              maxLength={30}
              aria-label="그룹 이름"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Enter' && !e.nativeEvent.isComposing)
                  saveRename();
                if (e.key === 'Escape') {
                  setDraft(group.name);
                  setRenaming(false);
                }
              }}
              className={`h-9 min-w-0 flex-1 rounded-full border-2 bg-field px-3.5 text-body-lg font-semibold outline-none ${accent.border}`}
            />
            <button
              type="button"
              onClick={saveRename}
              disabled={pending}
              className="h-8 flex-none rounded-full bg-fg px-3 text-caption text-ink"
            >
              저장
            </button>
          </>
        ) : (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <h2 className="truncate text-tagline font-semibold">
                {group.name}
              </h2>
              <span
                className={`flex h-[22px] flex-none items-center rounded-full bg-tile px-2 text-tiny tabular-nums ${accent.text}`}
              >
                {unit} {items.length}
              </span>
            </div>
            {!group.is_default && (
              <button
                type="button"
                onClick={() => {
                  setDraft(group.name);
                  setRenaming(true);
                }}
                className="flex h-8 flex-none items-center gap-1.5 rounded-full border border-card-line px-3 text-caption transition-transform duration-200 ease-press active:scale-95"
              >
                <Pencil aria-hidden="true" className="size-3" />
                이름
              </button>
            )}
          </>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="닫고 조망으로 돌아가기"
          title="닫기 (Esc)"
          className="grid size-8 flex-none place-items-center rounded-full transition-transform duration-200 ease-press hover:bg-hover active:scale-95"
        >
          <X aria-hidden="true" className="size-3.5 opacity-80" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {!empty && (
          <div
            role="tablist"
            aria-label="기간"
            className="mt-1 mb-2.5 flex gap-0.5 rounded-full border border-line-strong bg-field p-1"
          >
            {PERIODS.map((p) => {
              const on = pp === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setPp(p.key)}
                  className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-full px-1.5 text-small whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 ${on ? 'bg-switch-on font-semibold text-fg' : 'text-fg-dim'}`}
                >
                  {p.label}
                  <span className="opacity-60">
                    {items.filter((x) => inPeriod(x.created_at, p.key)).length}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {group.is_default && (
          <div className="mt-1 mb-2 flex items-start gap-2.5 rounded-card-lg border border-dashed border-line-control px-3.5 py-3">
            <Info
              aria-hidden="true"
              className="mt-0.5 size-4 flex-none opacity-80"
            />
            <span className="text-tiny leading-normal text-fg-muted">
              성운이에요. 아직 구체화되지 않은 아이디어를 조각으로 가볍게 남겨
              두는 곳입니다. 생각이 정리되면 조각을 다른 그룹으로 옮겨 기록으로
              만드세요.
            </span>
          </div>
        )}

        {!empty && (
          <div className="flex items-baseline gap-2 px-2 pt-2.5 pb-1.5">
            <span className="text-caption font-semibold">
              {pp === 'all' ? '전체 기록' : `${ppName} 넣은 기록`}
            </span>
            <span className="text-tiny text-fg-muted">{shown.length}개</span>
          </div>
        )}
        {!empty && shown.length === 0 && (
          <p className="px-2 pt-2 pb-3 text-caption text-fg-muted">
            {ppName} 넣은 기록이 없어요. 위에서 기간을 넓혀 보세요.
          </p>
        )}

        <ul className="flex flex-col">
          {shown.map((x) => {
            const on = checked.includes(x.record_id);
            const Icon = kindIcon(x);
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
                  className={`grid size-[22px] flex-none place-items-center rounded-[5px] ${on ? `border-2 ${accent.border} ${accent.bg}` : 'border-[1.5px] border-[rgba(255,255,255,0.3)]'}`}
                >
                  {on && (
                    <Check
                      aria-hidden="true"
                      className="size-3.5 text-ink"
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
                      {agoLabel(x.created_at)} · {x.kind}
                      {x.by_ai && ` · ${AI_SAVED_LABEL}`}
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

        {empty && (
          <div className="mx-1 my-3 flex flex-col items-center gap-3 rounded-window border-[1.5px] border-dashed border-[rgba(255,255,255,0.28)] px-6 py-10 text-center break-keep">
            <Upload aria-hidden="true" className="size-7 opacity-80" />
            <span className="text-body-lg font-semibold">
              이 그룹에는 아직 기록이 없어요.
            </span>
            <span className="text-caption text-fg-muted">
              파일·이미지·링크·텍스트를 여기에 끌어다 놓으면 이 그룹의 기록이
              됩니다.
            </span>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new Event('spacelog:add-record'))
              }
              className="flex h-11 items-center gap-1.5 rounded-full bg-accent pr-5 pl-4 text-caption transition-transform duration-200 ease-press active:scale-95"
            >
              <Plus aria-hidden="true" className="size-4" />
              기록 추가하기
            </button>
            <span className="text-tiny text-fg-muted">
              다른 그룹의 기록을 옮겨 올 수도 있어요.
            </span>
          </div>
        )}
      </div>

      {sheet && (
        <GroupEditSheet
          group={group}
          groups={groups}
          total={items.length}
          initial={sheet}
          className="mx-3 mb-3 flex min-h-0 flex-[0_1_auto] flex-col gap-3 rounded-window border border-card-divider bg-popover p-4"
          onPreview={preview}
          onClose={() => setSheet(null)}
          onDone={(m, next) => {
            if (next === undefined) {
              setSheet(null);
              setToast(m);
            } else onDone(m, next);
          }}
          onError={setToast}
        />
      )}

      {!sheet && (
        <footer className="relative flex flex-none flex-wrap items-center gap-2 border-t border-line px-4 py-3.5">
          {checked.length > 0 ? (
            <>
              <div className="relative flex-none">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={moveOpen}
                  onClick={() => {
                    setMoveOpen((v) => !v);
                    setDelArm(false);
                  }}
                  className={pill}
                >
                  그룹 이동
                </button>
                {moveOpen && (
                  <div
                    role="menu"
                    aria-label="옮길 그룹"
                    className="absolute bottom-[calc(100%+8px)] left-0 z-10 flex max-h-[300px] w-[220px] flex-col gap-0.5 overflow-y-auto rounded-window border border-card-divider bg-popover p-1.5 shadow-float"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        run(
                          () => moveRecords(checked, 'new'),
                          () => clearChecks(),
                        )
                      }
                      className={menuItem}
                    >
                      <Plus
                        aria-hidden="true"
                        className="size-3.5 opacity-80"
                      />
                      새 그룹으로 옮기기
                    </button>
                    {others.map((o) => (
                      <button
                        key={o.group_id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          const n = checked.length;
                          run(
                            () => moveRecords(checked, o.group_id),
                            () => {
                              clearChecks();
                              setToast(
                                `기록 ${n}개를 ‘${o.name}’ 그룹으로 옮겼어요`,
                              );
                            },
                          );
                        }}
                        className={menuItem}
                      >
                        <i
                          className={`block size-2 flex-none rounded-full ${groupAccent(o.color, o.is_default).bg}`}
                        />
                        <span className="min-w-0 flex-1 truncate">
                          {o.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!delArm) {
                    setDelArm(true);
                    setMoveOpen(false);
                    return;
                  }
                  const n = checked.length;
                  run(
                    () => deleteRecords(checked),
                    () => {
                      clearChecks();
                      setToast(`기록 ${n}개를 휴지통으로 옮겼어요`);
                    },
                  );
                }}
                className={`${pill} ${delArm ? 'border-accent bg-accent' : ''}`}
              >
                {delArm ? `${checked.length}개 지우기` : '삭제'}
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
          ) : (
            <>
              <span className="flex-1" />
              {/* '분류 안 된 기록'은 수정·합치기·삭제가 모두 없어 메뉴를 두지 않는다 (QA 2026-11-30) */}
              {!group.is_default && (
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                  onClick={() => setMenu((v) => !v)}
                  className={pill}
                >
                  그룹 편집
                  <ChevronDown aria-hidden="true" className="size-3.5" />
                </button>
              )}
              {menu && (
                <GroupMenu
                  className="absolute right-4 bottom-16 flex w-[200px] flex-col gap-0.5 rounded-window border border-card-divider bg-popover p-1.5 shadow-float"
                  onPick={(s) => {
                    setMenu(false);
                    setSheet(s);
                  }}
                />
              )}
            </>
          )}
        </footer>
      )}
      <Toast message={toast} onDone={clearToast} />
    </section>
  );
}
