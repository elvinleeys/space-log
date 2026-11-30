'use client';

import { ChevronDown } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { GroupDot, type GroupSummary } from '@/entities/group';
import { removeGroup } from '../api/removeGroup';

/**
 * 목록 창 그룹 메뉴의 '다른 그룹과 합치기'·'그룹 삭제'(기록이 있을 때) 확인 창 (시안 '그룹 지우기 확인').
 * 합치기: 옮길 그룹(분류 안 된 기록 제외)을 고르고 합친다. 삭제: 다른 그룹으로 옮기고 지우기(기본, 분류 안 된 기록이 먼저) / 함께 지우기
 */
export function GroupRemoveDialog({
  group,
  groups,
  total,
  kind,
  onClose,
  onDone,
  onError,
}: {
  group: GroupSummary;
  groups: GroupSummary[];
  /** 이 그룹의 전체 기록 수 */
  total: number;
  kind: 'merge' | 'delete';
  onClose: () => void;
  /** 끝난 뒤 안내. next: 기록을 옮긴 그룹 (함께 지우면 null) */
  onDone: (message: string, next: string | null) => void;
  onError: (message: string) => void;
}) {
  const merge = kind === 'merge';
  const others = groups
    .filter((g) => g.group_id !== group.group_id && !(merge && g.is_default))
    .sort((a, b) => Number(b.is_default) - Number(a.is_default));
  const [toId, setToId] = useState<string | null>(null);
  const [mode, setMode] = useState<'move' | 'all'>('move');
  const [selOpen, setSelOpen] = useState(false);
  const [pending, start] = useTransition();
  const to = others.find((g) => g.group_id === toId) ?? others[0];
  const move = (merge || mode === 'move') && !!to;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const go = () =>
    start(async () => {
      const res = await removeGroup(
        group.group_id,
        move ? { moveTo: to.group_id } : { withRecords: true },
      );
      if (!res.ok) return onError(res.message);
      onDone(
        merge
          ? `‘${to.name}’(으)로 합쳤어요`
          : move
            ? `기록 ${total}개를 ‘${to.name}’(으)로 옮기고 그룹을 지웠어요`
            : `‘${group.name}’ 그룹과 기록 ${total}개를 지웠어요`,
        move ? to.group_id : null,
      );
    });

  const title = merge
    ? `‘${group.name}’을(를) 어느 그룹과 합칠까요?`
    : `그룹 ‘${group.name}’을(를) 지울까요?`;

  const radio = (on: boolean, label: string, onClick: () => void) => (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className="flex min-h-11 w-full items-center gap-3 text-left text-caption"
    >
      <span
        className={`grid size-5 flex-none place-items-center rounded-full border-2 ${on ? 'border-accent' : 'border-[rgba(255,255,255,0.4)]'}`}
      >
        {on && <i className="block size-2.5 rounded-full bg-accent" />}
      </span>
      <span className="min-w-0 flex-1">{label}</span>
    </button>
  );

  const select = move && (
    <div className={`flex flex-col gap-1 ${merge ? '' : 'mb-2 ml-8'}`}>
      <button
        type="button"
        aria-label="옮길 그룹"
        aria-expanded={selOpen}
        onClick={() => setSelOpen((v) => !v)}
        className="flex h-11 min-w-0 items-center gap-2.5 rounded-[12px] border border-[rgba(255,255,255,0.18)] pr-3 pl-3.5 text-left text-caption"
      >
        <GroupDot color={to.color} isDefault={to.is_default} />
        <span className="min-w-0 flex-1 truncate">{to.name}</span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 flex-none opacity-70 transition-transform duration-200 ${selOpen ? 'rotate-180' : ''}`}
        />
      </button>
      {selOpen && (
        <div
          role="listbox"
          aria-label="옮길 그룹"
          className="flex max-h-[200px] flex-col gap-0.5 overflow-y-auto rounded-[12px] border border-line-strong p-1"
        >
          {others.map((g) => {
            const on = g.group_id === to.group_id;
            return (
              <button
                key={g.group_id}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => {
                  setToId(g.group_id);
                  setSelOpen(false);
                }}
                className={`flex h-9 min-w-0 flex-none items-center gap-2 rounded-[9px] px-2.5 text-left text-caption hover:bg-hover ${on ? 'bg-[rgba(255,255,255,0.1)]' : ''}`}
              >
                <GroupDot color={g.color} isDefault={g.is_default} size="sm" />
                <span className="min-w-0 flex-1 truncate">{g.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(0,0,0,0.5)] p-4"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full min-w-0 flex-[0_1_420px] flex-col gap-4 overflow-y-auto rounded-window border border-line-strong bg-dialog p-6"
      >
        <span className="text-body-lg font-semibold text-pretty">{title}</span>
        <div
          role="radiogroup"
          aria-label="기록 처리 방법"
          className="flex flex-col gap-1"
        >
          {!merge &&
            radio(move, `기록 ${total}개를 다른 그룹으로 옮기고 지우기`, () =>
              setMode('move'),
            )}
          {merge && (
            <span className="mb-2 text-caption text-pretty text-fg-muted">
              기록 {total}개를 고른 그룹으로 옮기고, ‘{group.name}’ 그룹은
              없어집니다.
            </span>
          )}
          {select}
          {!merge &&
            radio(!move, `기록 ${total}개를 함께 지우기`, () => {
              setMode('all');
              setSelOpen(false);
            })}
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-full border border-field-line px-[18px] text-caption transition-transform duration-200 ease-press active:scale-95"
          >
            취소
          </button>
          <button
            type="button"
            onClick={go}
            disabled={pending}
            className="h-10 rounded-full bg-accent px-5 text-caption font-semibold transition-transform duration-200 ease-press active:scale-95 disabled:opacity-40"
          >
            {merge ? '합치기' : '지우기'}
          </button>
        </div>
      </div>
    </div>
  );
}
