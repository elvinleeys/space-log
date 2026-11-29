'use client';

import { GROUP_COLORS, GROUP_SHAPES } from '@space-log/shared';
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
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { groupAccent, PlanetThumb, type GroupSummary } from '@/entities/group';
import { kindIcon, type RecordListItem } from '@/entities/record';
import { deleteRecords } from '@/features/delete-records';
import {
  COLOR_LABEL,
  removeGroup,
  SHAPE_LABEL,
  updateGroup,
} from '@/features/manage-group';
import { moveRecords } from '@/features/move-records';
import { addedDateLabel, inPeriod, type Period } from '@/shared/lib/period';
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

type Sheet = 'edit' | 'mergePick' | 'mergeConfirm' | 'delete' | null;

/**
 * 그룹 창 (시안 W02_PlanetPanel_v2, screens/04-planet-panel.md, 화면정의서 F-10).
 * 머리: 행성·이름·기록 n·이름 바꾸기. 기간 칩(개수, 처음은 홈 기간), 기록 목록(체크 → 그룹 이동·삭제), '그룹 편집'(수정·합치기·삭제).
 * shortcut: 기록 줄의 '>'(기록 상세)는 모양만 있다, 기록 상세(B10)를 만들면 연다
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
  const [ed, setEd] = useState({
    name: group.name,
    color: group.color ?? (group.is_default ? 'gray' : 'blue'),
    shape: group.shape,
  });
  const [mergeTo, setMergeTo] = useState<string | null>(null);
  const [delMode, setDelMode] = useState<'move' | 'delete'>('move');
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const [pending, start] = useTransition();
  const renameRef = useRef<HTMLInputElement>(null);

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

  const closeSheet = () => {
    if (sheet === 'edit') onPreview(null);
    setSheet(null);
  };
  const preview = (next: typeof ed) => {
    setEd(next);
    onPreview({ color: next.color, shape: next.shape });
  };

  const sheets: Record<
    Exclude<Sheet, null>,
    { title: string; cta: string; disabled: boolean; body?: string }
  > = {
    edit: { title: '그룹 수정', cta: '저장', disabled: !ed.name.trim() },
    mergePick: {
      title: '어느 그룹과 합칠까요?',
      cta: '다음',
      disabled: !mergeTo,
    },
    mergeConfirm: {
      title: '합치기 확인',
      cta: '합치기',
      disabled: false,
      body: `‘${group.name}’의 기록 ${items.length}개를 ‘${others.find((g) => g.group_id === mergeTo)?.name ?? ''}’로 옮기고, ‘${group.name}’ 그룹은 없어집니다.`,
    },
    delete: {
      title: '그룹 삭제',
      cta: '삭제',
      disabled: !empty && delMode === 'move' && !mergeTo,
      body: empty ? `‘${group.name}’ 그룹을 우주에서 지웁니다.` : undefined,
    },
  };
  const sh = sheet ? sheets[sheet] : null;

  const confirm = () => {
    if (!sheet || sh?.disabled) return;
    if (sheet === 'edit')
      return run(
        () =>
          updateGroup(group.group_id, {
            name: group.is_default ? undefined : ed.name,
            color: ed.color,
            shape: ed.shape,
          }),
        () => {
          setSheet(null);
          onPreview(null);
          setToast('그룹을 고쳤어요');
        },
      );
    if (sheet === 'mergePick') return setSheet('mergeConfirm');
    const target = others.find((g) => g.group_id === mergeTo);
    if (sheet === 'mergeConfirm')
      return run(
        () => removeGroup(group.group_id, { moveTo: mergeTo }),
        () => onDone(`‘${group.name}’을 ‘${target?.name}’에 합쳤어요`, mergeTo),
      );
    // 그룹 삭제: 빈 그룹은 그냥, 기록이 있으면 옮기고 지우기(기본) 또는 함께 지우기
    run(
      () =>
        removeGroup(
          group.group_id,
          empty
            ? {}
            : delMode === 'move'
              ? { moveTo: mergeTo }
              : { withRecords: true },
        ),
      () => onDone(`‘${group.name}’ 그룹을 지웠어요`, null),
    );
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

  const targetList = (
    onPick: (id: string) => void,
    selected: string | null,
  ) => (
    <div className="flex flex-col gap-1">
      {others.map((o) => {
        const on = selected === o.group_id;
        return (
          <button
            key={o.group_id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(o.group_id)}
            className={`flex h-10 flex-none items-center gap-2.5 rounded-[11px] px-3 ${on ? `border-2 ${accent.border}` : 'border border-card-divider'}`}
          >
            <PlanetThumb
              shape={o.shape}
              color={o.color}
              isDefault={o.is_default}
              className="size-5"
            />
            <span className="min-w-0 flex-1 truncate text-left text-caption">
              {o.name}
            </span>
            <span className="text-tiny text-fg-muted">
              {o.is_default ? '조각' : '기록'} {o.count}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <section
      aria-label={`${group.name} 그룹`}
      className="fixed top-6 right-6 bottom-4 z-40 flex w-[464px] flex-col overflow-hidden rounded-window border border-card-divider bg-[rgba(30,30,32,0.9)] backdrop-blur-[20px] backdrop-saturate-180 max-compact:inset-x-0 max-compact:top-[72px] max-compact:bottom-0 max-compact:w-auto max-compact:rounded-b-none"
    >
      <header className="flex flex-none items-center gap-3 border-b border-line px-5 pt-5 pb-4">
        <PlanetThumb
          shape={group.shape}
          color={group.color}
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
                className={`flex items-center gap-3 rounded-[11px] p-2 ${on ? 'bg-card' : ''}`}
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
                <div className="flex min-w-0 flex-1 items-center gap-3">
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
                      {addedDateLabel(x.created_at)} · {x.kind}
                    </span>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-3.5 flex-none opacity-40"
                  />
                </div>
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

      {sh && (
        <div className="mx-3 mb-3 flex min-h-0 flex-[0_1_auto] flex-col gap-3 rounded-window border border-card-divider bg-popover p-4">
          <span className="flex-none text-caption font-semibold">
            {sh.title}
          </span>
          <div className="flex min-h-0 flex-[1_1_auto] flex-col gap-3 overflow-y-auto">
            {sheet === 'edit' && (
              <div className="flex flex-col gap-3.5">
                <label className="flex flex-col gap-1.5">
                  <span className="text-tiny text-fg-muted">이름</span>
                  <input
                    value={ed.name}
                    disabled={group.is_default}
                    maxLength={30}
                    aria-label="그룹 이름"
                    onChange={(e) => setEd({ ...ed, name: e.target.value })}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="h-10 rounded-full border border-[rgba(255,255,255,0.18)] bg-field px-3.5 text-caption outline-none focus:border-link disabled:opacity-60"
                  />
                </label>
                <div className="flex flex-col gap-1.5">
                  <span className="text-tiny text-fg-muted">색상</span>
                  <div
                    role="radiogroup"
                    aria-label="그룹 색상"
                    className="flex flex-wrap gap-2"
                  >
                    {[
                      ...GROUP_COLORS,
                      ...(group.is_default ? ['gray'] : []),
                    ].map((c) => {
                      const on = ed.color === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          aria-label={COLOR_LABEL[c]}
                          title={COLOR_LABEL[c]}
                          onClick={() => preview({ ...ed, color: c })}
                          className={`grid size-11 place-items-center rounded-full border-2 transition-transform duration-200 ease-press active:scale-95 ${on ? 'border-fg' : 'border-transparent'}`}
                        >
                          <PlanetThumb
                            shape={c === 'gray' ? 'nebula' : 'basic'}
                            color={c}
                            isDefault={false}
                            fit="swatch"
                            className="size-[30px]"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-tiny text-fg-muted">모양</span>
                  <div
                    role="radiogroup"
                    aria-label="그룹 모양"
                    className="flex flex-wrap gap-1.5"
                  >
                    {GROUP_SHAPES.map((s) => {
                      const on = ed.shape === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => preview({ ...ed, shape: s })}
                          className={`h-9 rounded-full border px-3.5 text-caption ${on ? 'border-fg bg-fg text-ink' : 'border-line-control text-fg'}`}
                        >
                          {SHAPE_LABEL[s]}
                        </button>
                      );
                    })}
                  </div>
                  {(ed.shape === 'earth' || ed.shape === 'probe') && (
                    <span className="text-tiny leading-normal text-fg-muted">
                      지구와 탐사선은 사진 그대로 보여요. 고른 색상은 이름표와
                      패널의 포인트 컬러에만 쓰여요.
                    </span>
                  )}
                  {ed.shape === 'nebula' && (
                    <span className="text-tiny leading-normal text-fg-muted">
                      성운: 아직 구체화되지 않은 아이디어를 간단히 남기는
                      곳이에요. 여기에 넣은 것은 기록(별)이 되기 전의 ‘조각’으로
                      셉니다.
                    </span>
                  )}
                </div>
              </div>
            )}
            {sheet === 'mergePick' && targetList(setMergeTo, mergeTo)}
            {sheet === 'delete' && !empty && (
              <div role="radiogroup" className="flex flex-col gap-2">
                {(
                  [
                    [
                      'move',
                      `기록 ${items.length}개를 다른 그룹으로 옮기고 지우기`,
                    ],
                    ['delete', `기록 ${items.length}개를 함께 지우기`],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={delMode === k}
                    onClick={() => setDelMode(k)}
                    className="flex items-center gap-2.5 text-left text-caption"
                  >
                    <span
                      className={`grid size-[18px] flex-none place-items-center rounded-full border-2 ${delMode === k ? accent.border : 'border-line-control'}`}
                    >
                      {delMode === k && (
                        <i
                          className={`block size-2 rounded-full ${accent.bg}`}
                        />
                      )}
                    </span>
                    {label}
                  </button>
                ))}
                {delMode === 'move' && targetList(setMergeTo, mergeTo)}
              </div>
            )}
            {sh.body && (
              <span className="text-caption text-fg-muted">{sh.body}</span>
            )}
          </div>
          <div className="flex flex-none justify-end gap-2">
            <button
              type="button"
              onClick={closeSheet}
              className="h-9 rounded-full bg-secondary px-4 text-caption hover:bg-secondary-hover"
            >
              취소
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={sh.disabled || pending}
              className="h-9 rounded-full bg-accent px-4 text-caption disabled:opacity-40"
            >
              {sh.cta}
            </button>
          </div>
        </div>
      )}

      {!sh && (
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
                      setToast(`기록 ${n}개를 지웠어요`);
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
              {menu && (
                <div
                  role="menu"
                  className="absolute right-4 bottom-16 flex w-[200px] flex-col gap-0.5 rounded-window border border-card-divider bg-popover p-1.5 shadow-float"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenu(false);
                      setEd({
                        name: group.name,
                        color:
                          group.color ?? (group.is_default ? 'gray' : 'blue'),
                        shape: group.shape,
                      });
                      setSheet('edit');
                    }}
                    className={menuItem}
                  >
                    그룹 수정
                  </button>
                  {/* '분류 안 된 기록'은 합치기·삭제가 없다 (지울 수 없는 그룹) */}
                  {!group.is_default && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={others.length === 0}
                        onClick={() => {
                          setMenu(false);
                          setMergeTo(null);
                          setSheet('mergePick');
                        }}
                        className={menuItem}
                      >
                        다른 그룹과 합치기
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenu(false);
                          setMergeTo(null);
                          setDelMode('move');
                          setSheet('delete');
                        }}
                        className={menuItem}
                      >
                        그룹 삭제
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </footer>
      )}
      <Toast message={toast} onDone={clearToast} />
    </section>
  );
}
