'use client';

import { ChevronDown, Plus } from 'lucide-react';
import { useEffect, useRef, useState, useTransition } from 'react';
import { GroupDot, type GroupSummary } from '@/entities/group';
import { TipBubble } from '@/shared/ui/TipBubble';
import { moveRecords } from '../api/moveRecords';

const item =
  'flex h-9 w-full flex-none items-center gap-2 rounded-[9px] px-2.5 text-left text-small hover:bg-hover disabled:opacity-50';

/**
 * 그룹 이동 (screens/06-record-list.md, 시안 '옮길 그룹' 메뉴).
 * 고른 게 없으면 안내 말풍선, 고르면 '+ 새 그룹으로 옮기기'와 그룹 목록. 옮기면 onMoved로 안내 문구를 넘긴다
 */
export function MoveRecordsMenu({
  ids,
  groups,
  className = '',
  onMoved,
  onError,
}: {
  ids: string[];
  groups: GroupSummary[];
  className?: string;
  onMoved: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState(false);
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tip) return;
    const t = setTimeout(() => setTip(false), 2200);
    return () => clearTimeout(t);
  }, [tip]);

  // 바깥을 누르거나 Esc를 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) =>
      !box.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  const move = (target: string) =>
    start(async () => {
      const res = await moveRecords(ids, target);
      setOpen(false);
      if (res.ok)
        onMoved(`기록 ${res.moved}개를 '${res.groupName}' 그룹으로 옮겼어요`);
      else onError(res.message);
    });

  return (
    <div ref={box} className={`relative z-20 flex-none ${className}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (ids.length ? setOpen((v) => !v) : setTip(true))}
        className="flex h-9 items-center gap-1.5 rounded-full border border-line-control px-3.5 text-small font-semibold whitespace-nowrap transition-transform duration-200 ease-press hover:bg-hover active:scale-95"
      >
        그룹 이동
        <ChevronDown aria-hidden="true" className="size-3.5 opacity-70" />
      </button>
      {tip && <TipBubble>옮길 기록을 먼저 체크해 주세요</TipBubble>}
      {/* 고른 것이 없어지면 메뉴도 그리지 않는다 */}
      {open && ids.length > 0 && (
        <div
          role="menu"
          aria-label="옮길 그룹"
          className="absolute top-[42px] right-0 flex max-h-80 w-[220px] flex-col gap-0.5 overflow-auto rounded-card-lg border border-card-line bg-popover p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.28)] max-wide:right-auto max-wide:left-0"
        >
          <button
            type="button"
            role="menuitem"
            disabled={pending}
            onClick={() => move('new')}
            className={item}
          >
            <Plus
              aria-hidden="true"
              className="size-3.5 flex-none opacity-80"
            />
            새 그룹으로 옮기기
          </button>
          {groups.map((g) => (
            <button
              key={g.group_id}
              type="button"
              role="menuitem"
              disabled={pending}
              onClick={() => move(g.group_id)}
              className={item}
            >
              <GroupDot color={g.color} isDefault={g.is_default} size="sm" />
              <span className="truncate">{g.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
