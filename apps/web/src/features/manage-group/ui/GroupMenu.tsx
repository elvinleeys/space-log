import { Merge, Pencil, Trash2, type LucideIcon } from 'lucide-react';
import type { GroupSheet } from './GroupEditSheet';

const ITEMS: [Exclude<GroupSheet, 'mergeConfirm'>, string, LucideIcon][] = [
  ['edit', '그룹 수정', Pencil],
  ['mergePick', '다른 그룹과 합치기', Merge],
  ['delete', '그룹 삭제', Trash2],
];

/** 그룹 메뉴 (그룹 창 '그룹 편집', 목록 창 행 …). '분류 안 된 기록'에는 띄우지 않는다 */
export function GroupMenu({
  className,
  deleteLabel,
  onPick,
}: {
  className: string;
  /** 빈 그룹을 지울 때 '한 번 더 눌러 삭제' (목록 창) */
  deleteLabel?: string;
  onPick: (sheet: Exclude<GroupSheet, 'mergeConfirm'>) => void;
}) {
  return (
    <div role="menu" className={className}>
      {ITEMS.map(([k, label, Icon]) => (
        <button
          key={k}
          type="button"
          role="menuitem"
          onClick={() => onPick(k)}
          className="flex h-9 w-full items-center gap-2 rounded-[9px] px-2.5 text-left text-caption hover:bg-hover"
        >
          <Icon aria-hidden="true" className="size-3.5 flex-none opacity-80" />
          {k === 'delete' && deleteLabel ? deleteLabel : label}
        </button>
      ))}
    </div>
  );
}
