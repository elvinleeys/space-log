'use client';

import { ChevronDown, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { groupAccent, type GroupSummary } from '@/entities/group';
import type { RecordListItem } from '@/entities/record';
import { moveRecords } from '@/features/move-records';

/** 카드로 보여 줄 개수 (시안: 최근 3개, 나머지는 아래 표에서 체크 후 그룹 이동) */
const CARD_LIMIT = 3;

const pill =
  'flex h-8 items-center rounded-full border border-line-control text-small whitespace-nowrap text-fg no-underline transition-transform duration-200 ease-press active:scale-95';

/**
 * 빠른 분류 카드 (화면정의서 F-08, 시안 '이유 채우기 · 문서'). List에서 '분류 안 된 기록'을 골랐을 때만 목록 위에 뜬다.
 * 카드마다 '빠른 분류 ⌄'를 펼쳐 그룹 버튼을 누르면 바로 옮기고 카드가 빠진다 (서버 액션이 목록을 다시 그림).
 * AI 추천 그룹은 표시하지 않는다 (2026-11-30 결정: 시안 그대로, 추천은 기록 상세 'AI 추천')
 */
export function UnsortedCards({
  items,
  groups,
  detailHref,
  onDone,
}: {
  /** '분류 안 된 기록'의 지금 기록 (최근 넣은 순) */
  items: RecordListItem[];
  groups: GroupSummary[];
  detailHref: (recordId: string) => string;
  /** 옮긴 뒤(또는 실패) 안내 */
  onDone: (message: string) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (items.length === 0) return null;
  const targets = groups.filter((g) => !g.is_default);

  const move = (recordId: string, target: string) =>
    start(async () => {
      setOpen(null);
      const res = await moveRecords([recordId], target);
      if (!res.ok) return onDone(res.message);
      onDone(
        target === 'new'
          ? `‘${res.groupName}’ 그룹을 만들어 옮겼어요`
          : `‘${res.groupName}’ 그룹으로 옮겼어요`,
      );
    });

  return (
    <section
      aria-label="분류되지 않은 기록"
      className="mb-3 flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span className="flex-none text-body-lg leading-[1.35] font-semibold whitespace-nowrap">
          분류되지 않은 기록 {items.length}개
        </span>
        <span className="min-w-0 flex-[1_1_220px] text-small leading-[1.45] text-pretty text-[#cccccc]">
          그룹을 골라 바로 옮겨요. 우주에서는 성운으로 떠 있어요.
        </span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
        {items.slice(0, CARD_LIMIT).map((item) => {
          const on = open === item.record_id;
          return (
            <div
              key={item.record_id}
              className="flex min-w-0 flex-col gap-2.5 rounded-[14px] border border-[rgba(255,255,255,0.08)] bg-card-2 p-3.5"
            >
              <span className="truncate text-caption font-semibold">
                {item.title}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-expanded={on}
                  onClick={() => setOpen(on ? null : item.record_id)}
                  className={`${pill} gap-1.5 pr-2.5 pl-3`}
                >
                  빠른 분류
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-3.5 opacity-70 transition-transform duration-200 ${on ? 'rotate-180' : ''}`}
                  />
                </button>
                <Link
                  href={detailHref(item.record_id)}
                  scroll={false}
                  className={`${pill} px-3 hover:bg-[rgba(255,255,255,0.04)]`}
                >
                  상세보기
                </Link>
              </div>
              {on && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {targets.map((g) => (
                    <button
                      key={g.group_id}
                      type="button"
                      disabled={pending}
                      onClick={() => move(item.record_id, g.group_id)}
                      className={`${pill} gap-1.5 px-3`}
                    >
                      <i
                        className={`block size-1.5 flex-none rounded-full ${groupAccent(g.color, g.is_default).bg}`}
                      />
                      {g.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => move(item.record_id, 'new')}
                    className={`${pill} gap-1 border-dashed px-3`}
                  >
                    <Plus aria-hidden="true" className="size-3.5" />새 그룹
                    추가하기
                  </button>
                </div>
              )}
            </div>
          );
        })}
        <button
          type="button"
          aria-label="분류되지 않은 기록 추가"
          title="분류되지 않은 기록 추가"
          // 기록 넣기 창: 지금 고른 그룹('분류 안 된 기록')을 넣을 그룹으로 연다 (HomeActions)
          onClick={() => window.dispatchEvent(new Event('spacelog:add-record'))}
          className="grid min-h-24 place-items-center rounded-[14px] border-[1.5px] border-dashed border-line-control transition-transform duration-200 ease-press hover:bg-[rgba(255,255,255,0.04)] active:scale-[0.97]"
        >
          <Plus aria-hidden="true" className="size-[22px] opacity-70" />
        </button>
      </div>
    </section>
  );
}
