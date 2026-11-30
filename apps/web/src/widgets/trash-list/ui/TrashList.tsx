'use client';

import { RotateCcw } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useState, useTransition, type ReactNode } from 'react';
import { GroupDot, type GroupSummary } from '@/entities/group';
import {
  RecordRow,
  trashedByLabel,
  trashLeft,
  trashLeftLabel,
  type TrashItem,
} from '@/entities/record';
import { DeleteRecordsButton, restoreTrash } from '@/features/delete-records';
import { SelectBox } from '@/shared/ui/SelectBox';
import { Toast } from '@/shared/ui/Toast';

const toolBtn =
  'flex h-9 items-center gap-1.5 rounded-full border border-line-control px-3.5 text-small whitespace-nowrap transition-transform duration-200 ease-press hover:bg-hover active:scale-95';

/**
 * List 휴지통 (이미지 list_mode_bin*): 기록 표 모양 그대로 지운 기록을 보여 준다.
 * 열: 제목·지운 곳 | 원래 그룹 | 남은 기간. 고르면 'n개 선택 · 되살리기 · 완전 삭제 · 취소', 완전 삭제는 두 번 누른다
 */
export function TrashList({
  items,
  groups,
  query,
  detail,
}: {
  items: TrashItem[];
  groups: GroupSummary[];
  query: string;
  /** 휴지통 기록 상세. 있으면 머리줄은 두고 표 자리에 상세 */
  detail?: ReactNode;
}) {
  const params = useSearchParams();
  const detailHref = (id: string) => {
    const next = new URLSearchParams(params.toString());
    next.set('record', id);
    next.delete('from');
    return `/?${next.toString()}`;
  };
  const [selected, setSelected] = useState<string[]>([]);
  const [armed, setArmed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const [pending, start] = useTransition();

  const byId = new Map(groups.map((g) => [g.group_id, g]));
  const n = items.length;
  const choose = (next: string[]) => {
    setSelected(next);
    setArmed(false);
  };
  const toggle = (id: string) =>
    choose(
      selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id],
    );
  const visible = items.map((i) => i.record_id);
  const onPage = visible.filter((id) => selected.includes(id)).length;
  const all: boolean | 'mixed' =
    onPage === 0 ? false : onPage === visible.length ? true : 'mixed';
  const toggleAll = () =>
    choose(
      all === true
        ? selected.filter((id) => !visible.includes(id))
        : [...new Set([...selected, ...visible])],
    );
  const cancel = () => (armed ? setArmed(false) : choose([]));
  const restore = () =>
    selected.length &&
    start(async () => {
      const res = await restoreTrash(selected);
      setToast(res.message);
      if (res.ok) choose([]);
    });

  const row = (item: TrashItem) => {
    const g = item.group_lost ? undefined : byId.get(item.group_id);
    const groupName = g?.name ?? '없어진 그룹';
    const left = trashLeft(item.trashed_at);
    return (
      <RecordRow
        key={item.record_id}
        item={{
          record_id: item.record_id,
          record_type: item.record_type,
          title: item.title,
          kind: `${item.label} · ${trashedByLabel(item.trashed_by)}`,
          by_ai: false,
          file_type: item.file_type,
          status: 'done',
          group_id: item.group_id,
          created_at: item.trashed_at,
        }}
        query={query}
        dateLabel={trashLeftLabel(item.trashed_at)}
        dateDanger={left.today}
        groupName={groupName}
        href={detailHref(item.record_id)}
        leading={
          <SelectBox
            checked={selected.includes(item.record_id)}
            onChange={() => toggle(item.record_id)}
            label={`${item.title} 선택`}
          />
        }
        group={
          g ? (
            <>
              <GroupDot color={g.color} isDefault={g.is_default} size="sm" />
              <span className="truncate">{g.name}</span>
            </>
          ) : (
            <>
              <GroupDot color={null} isDefault size="sm" />
              <span className="truncate text-fg-faint">없어진 그룹</span>
            </>
          )
        }
      />
    );
  };

  return (
    <section
      aria-label="휴지통"
      className="flex flex-1 flex-col gap-3 max-wide:min-h-0"
    >
      <div className="flex min-h-[42px] flex-none flex-wrap items-center gap-2">
        <h1 className="mr-2 text-body-lg font-semibold max-wide:basis-full max-wide:pb-2">
          휴지통 · 기록 {n}개
          <span className="ml-1.5 text-small font-normal text-fg-muted">
            · 30일 뒤 완전히 지워져요
          </span>
        </h1>
        <span className="flex-1 max-wide:hidden" />
        {!detail && selected.length > 0 && (
          <span className="text-small font-semibold whitespace-nowrap max-wide:hidden">
            {selected.length}개 선택
          </span>
        )}
        {!detail && (
          <>
            <button
              type="button"
              onClick={restore}
              disabled={!selected.length || pending}
              title={
                selected.length ? undefined : '되살릴 기록을 체크해 주세요'
              }
              className={`${toolBtn} font-semibold disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100`}
            >
              <RotateCcw aria-hidden="true" className="size-[15px]" />
              되살리기
            </button>
            {selected.length > 0 && (
              <>
                <DeleteRecordsButton
                  purge
                  ids={selected}
                  armed={armed}
                  onArm={setArmed}
                  onDone={() => {
                    choose([]);
                    setToast('완전히 지웠어요');
                  }}
                  onError={(m) => {
                    setArmed(false);
                    setToast(m);
                  }}
                />
                <button
                  type="button"
                  onClick={cancel}
                  className={`${toolBtn} max-wide:hidden`}
                >
                  취소
                </button>
              </>
            )}
          </>
        )}
      </div>

      {detail}

      {!detail && (
        <div className="overflow-hidden rounded-window border border-line-strong bg-table max-wide:min-h-0 max-wide:overflow-y-auto max-wide:overscroll-contain">
          <div className="flex h-10 items-center border-b border-line-soft px-4 text-tiny text-fg-disabled max-wide:sticky max-wide:top-0 max-wide:z-20 max-wide:h-12 max-wide:bg-panel">
            <span className="flex w-10 flex-none items-center">
              <SelectBox
                checked={all}
                onChange={toggleAll}
                label="전체 선택"
                disabled={n === 0}
              />
            </span>
            <span className="flex-1 max-wide:hidden">제목 · 지운 곳</span>
            <span className="w-40 max-wide:hidden">원래 그룹</span>
            <span className="w-[84px] max-wide:hidden">남은 기간</span>
            <span className="flex-1 text-small font-semibold text-fg wide:hidden">
              전체 선택
            </span>
            {selected.length > 0 && (
              <span className="flex items-center gap-3 wide:hidden">
                <span className="text-small font-semibold whitespace-nowrap text-fg">
                  {selected.length}개 선택
                </span>
                <button
                  type="button"
                  onClick={cancel}
                  className={`${toolBtn} text-fg`}
                >
                  취소
                </button>
              </span>
            )}
          </div>
          {n === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center break-keep">
              <p className="text-body-lg font-semibold">
                {query
                  ? '검색어와 맞는 지운 기록이 없어요'
                  : '휴지통이 비어 있어요'}
              </p>
              <p className="text-caption text-fg-muted">
                지운 기록은 여기서 30일 동안 되살릴 수 있어요.
              </p>
            </div>
          ) : (
            <ul>{items.map(row)}</ul>
          )}
        </div>
      )}
      <Toast message={toast} onDone={clearToast} />
    </section>
  );
}
