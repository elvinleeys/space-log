'use client';

import { GROUP_COLORS, GROUP_SHAPES } from '@space-log/shared';
import { useState, useTransition } from 'react';
import { groupAccent, PlanetThumb, type GroupSummary } from '@/entities/group';
import { removeGroup } from '../api/removeGroup';
import { updateGroup } from '../api/updateGroup';
import { COLOR_LABEL, SHAPE_LABEL } from '../model/labels';

export type GroupSheet = 'edit' | 'mergePick' | 'mergeConfirm' | 'delete';

/**
 * 그룹 수정 · 다른 그룹과 합치기 · 그룹 삭제 창 (screens/04-planet-panel.md, 화면정의서 F-05).
 * Space 그룹 창 아래와 목록 창 그룹 행 아래에서 같이 쓴다. '분류 안 된 기록'에는 열지 않는다 (서버도 거절)
 */
export function GroupEditSheet({
  group,
  groups,
  total,
  initial,
  className,
  onPreview,
  onClose,
  onDone,
  onError,
}: {
  group: GroupSummary;
  /** 합치기·옮길 대상 후보 (자기 자신은 빠진다) */
  groups: GroupSummary[];
  /** 이 그룹의 전체 기록 수 */
  total: number;
  initial: Exclude<GroupSheet, 'mergeConfirm'>;
  className: string;
  /** 수정 중 색·모양 미리 보기 (null: 원래대로) */
  onPreview?: (p: { color: string; shape: string } | null) => void;
  onClose: () => void;
  /** 성공 안내. next가 undefined면 그룹이 그대로 있고(수정), 아니면 그룹이 없어졌다 (이어서 볼 그룹 또는 null) */
  onDone: (message: string, next?: string | null) => void;
  onError: (message: string) => void;
}) {
  const accent = groupAccent(group.color, group.is_default);
  const others = groups.filter((g) => g.group_id !== group.group_id);
  const empty = total === 0;
  const [sheet, setSheet] = useState<GroupSheet>(initial);
  const [ed, setEd] = useState({
    name: group.name,
    color: group.color ?? GROUP_COLORS[0],
    shape: group.shape,
  });
  const [mergeTo, setMergeTo] = useState<string | null>(null);
  const [delMode, setDelMode] = useState<'move' | 'delete'>('move');
  const [pending, start] = useTransition();

  const run = (
    job: () => Promise<{ ok: boolean; message?: string }>,
    ok: () => void,
  ) =>
    start(async () => {
      const res = await job();
      if (res.ok) ok();
      else onError(res.message ?? '잠시 후 다시 시도해 주세요');
    });

  const preview = (next: typeof ed) => {
    setEd(next);
    onPreview?.({ color: next.color, shape: next.shape });
  };
  const close = () => {
    onPreview?.(null);
    onClose();
  };

  const target = others.find((g) => g.group_id === mergeTo);
  const sheets: Record<
    GroupSheet,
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
      body: `‘${group.name}’의 기록 ${total}개를 ‘${target?.name ?? ''}’로 옮기고, ‘${group.name}’ 그룹은 없어집니다.`,
    },
    delete: {
      title: '그룹 삭제',
      cta: '삭제',
      disabled: !empty && delMode === 'move' && !mergeTo,
      body: empty ? `‘${group.name}’ 그룹을 우주에서 지웁니다.` : undefined,
    },
  };
  const sh = sheets[sheet];

  const confirm = () => {
    if (sh.disabled) return;
    if (sheet === 'edit')
      return run(
        () =>
          updateGroup(group.group_id, {
            name: ed.name,
            color: ed.color,
            shape: ed.shape,
          }),
        () => {
          onPreview?.(null);
          onDone('그룹을 고쳤어요');
        },
      );
    if (sheet === 'mergePick') return setSheet('mergeConfirm');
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

  const targetList = (
    <div className="flex flex-col gap-1">
      {others.map((o) => {
        const on = mergeTo === o.group_id;
        return (
          <button
            key={o.group_id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => setMergeTo(o.group_id)}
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
              {o.is_default ? '조각' : '기록'} {o.total}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div role="dialog" aria-label={sh.title} className={className}>
      <span className="flex-none text-caption font-semibold">{sh.title}</span>
      <div className="flex min-h-0 flex-[1_1_auto] flex-col gap-3 overflow-y-auto">
        {sheet === 'edit' && (
          <div className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className="text-tiny text-fg-muted">이름</span>
              <input
                value={ed.name}
                maxLength={30}
                aria-label="그룹 이름"
                onChange={(e) => setEd({ ...ed, name: e.target.value })}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing)
                    confirm();
                  if (e.key === 'Escape') close();
                }}
                className="h-10 rounded-full border border-[rgba(255,255,255,0.18)] bg-field px-3.5 text-caption outline-none focus:border-link"
              />
            </label>
            <div className="flex flex-col gap-1.5">
              <span className="text-tiny text-fg-muted">색상</span>
              <div
                role="radiogroup"
                aria-label="그룹 색상"
                className="flex flex-wrap gap-1.5"
              >
                {GROUP_COLORS.map((c) => {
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
                      className={`grid size-10 place-items-center rounded-full border-2 transition-transform duration-200 ease-press active:scale-95 ${on ? 'border-fg' : 'border-transparent'}`}
                    >
                      <PlanetThumb
                        shape={ed.shape}
                        color={c}
                        isDefault={false}
                        fit="swatch"
                        className="size-8"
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
                  성운: 아직 구체화되지 않은 아이디어를 간단히 남기는 곳이에요.
                  여기에 넣은 것은 기록(별)이 되기 전의 ‘조각’으로 셉니다.
                </span>
              )}
            </div>
          </div>
        )}
        {sheet === 'mergePick' && targetList}
        {sheet === 'delete' && !empty && (
          <div role="radiogroup" className="flex flex-col gap-2">
            {(
              [
                ['move', `기록 ${total}개를 다른 그룹으로 옮기고 지우기`],
                ['delete', `기록 ${total}개를 함께 지우기`],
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
                    <i className={`block size-2 rounded-full ${accent.bg}`} />
                  )}
                </span>
                {label}
              </button>
            ))}
            {delMode === 'move' && targetList}
          </div>
        )}
        {sh.body && (
          <span className="text-caption text-fg-muted">{sh.body}</span>
        )}
      </div>
      <div className="flex flex-none justify-end gap-2">
        <button
          type="button"
          onClick={close}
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
  );
}
