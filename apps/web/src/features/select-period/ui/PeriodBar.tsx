'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useState } from 'react';
import {
  isYmd,
  shiftRange,
  type DayRange,
  type Period,
} from '@/shared/lib/period';
import { useQueryUpdate } from '@/shared/lib/useQueryUpdate';
import { Toast } from '@/shared/ui/Toast';
import { DateField } from './DateField';

const TABS: { key: Exclude<Period, 'custom'>; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'today', label: '오늘' },
  { key: 'week', label: '이번 주' },
  { key: 'month', label: '이번 달' },
];

const arrow =
  'grid size-6 flex-none place-items-center rounded-full hover:bg-hover wide:size-7';

/**
 * 홈 기간 바 (시안 '기간 바'): ‹ 직접 지정 › | 전체 · 오늘 · 이번 주 · 이번 달.
 * 직접 지정을 누르면 눌린 상태가 되고 바 아래쪽에 날짜 칸이 열린다. 바는 화면 맨 위에 떠서 아래로만 늘어난다
 */
export function PeriodBar({
  period,
  range,
  disabled = false,
}: {
  period: Period;
  /** 지금 기간의 날짜 범위. 전체(또는 날짜를 아직 안 고른 직접 지정)는 null */
  range: DayRange | null;
  /** 기간을 적용하지 않는 화면(List 휴지통)에서는 흐리게 두고 누를 수 없게 한다 */
  disabled?: boolean;
}) {
  const update = useQueryUpdate();
  const params = useSearchParams();
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const isCustom = period === 'custom';
  const from = params.get('from');
  const to = params.get('to');

  const shift = (dir: -1 | 1) => {
    const next = shiftRange(range, dir);
    if (next) update({ period: 'custom', from: next.from, to: next.to });
    else
      setToast(
        isCustom
          ? '시작 날짜와 끝 날짜를 먼저 골라 주세요'
          : '전체 기간에서는 앞뒤로 넘길 수 없어요',
      );
  };

  return (
    // 넓은 화면: 자리(58px)만 잡고 바는 맨 위에 떠서 아래로 늘어난다. 목록 툴바(z-20)·말풍선(z-30)보다 위.
    // 모바일: 상단바 아래에 끼워 넣어 아래 내용을 민다 (시안 모바일)
    <div
      aria-disabled={disabled || undefined}
      title={disabled ? '휴지통에는 기간을 적용하지 않아요' : undefined}
      className={`relative z-30 flex-none max-wide:w-full wide:h-[58px] wide:w-[465px] ${disabled ? 'pointer-events-none opacity-40' : ''}`}
    >
      <div className="flex flex-col gap-1.5 rounded-[28px] border border-line-strong bg-float p-1.5 backdrop-blur-[20px] backdrop-saturate-180 wide:absolute wide:top-0 wide:right-0 wide:z-40">
        {/* 모바일은 시안과 달리 가로 스크롤 없이 폭에 맞춘다: 글자는 화면 폭 비례(12~14px), 탭은 남는 폭을 나눠 가진다 */}
        <div className="flex h-11 items-center">
          <div
            className={`flex h-11 flex-none items-center gap-0.5 rounded-full px-0.5 wide:px-1 ${isCustom ? 'bg-switch-on' : ''}`}
          >
            <button
              type="button"
              onClick={() => shift(-1)}
              aria-label="이전 기간"
              className={arrow}
            >
              <ChevronLeft aria-hidden="true" className="size-4 opacity-80" />
            </button>
            <button
              type="button"
              onClick={() =>
                update({
                  period: isCustom ? 'today' : 'custom',
                  from: null,
                  to: null,
                })
              }
              aria-pressed={isCustom}
              className={`h-11 px-0.5 text-fluid whitespace-nowrap wide:text-caption ${isCustom ? 'font-semibold' : ''}`}
            >
              직접 지정
            </button>
            <button
              type="button"
              onClick={() => shift(1)}
              aria-label="다음 기간"
              className={arrow}
            >
              <ChevronRight aria-hidden="true" className="size-4 opacity-80" />
            </button>
          </div>
          <i
            aria-hidden="true"
            className="mx-1.5 block h-5 w-px flex-none bg-line-control wide:mx-2"
          />
          <div
            role="tablist"
            aria-label="기간"
            data-guide="period"
            className="flex min-w-0 flex-1 gap-0.5 wide:flex-none"
          >
            {TABS.map((t) => {
              const on = period === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() =>
                    update({ period: t.key, from: null, to: null })
                  }
                  className={`h-11 min-w-0 flex-1 rounded-full px-0.5 text-fluid whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 wide:w-[76px] wide:flex-none wide:px-1.5 wide:text-caption ${on ? 'bg-switch-on font-semibold text-fg' : 'text-fg-muted hover:bg-hover'}`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {isCustom && (
          <div className="flex items-center gap-2 px-1.5 pb-0.5">
            <DateField
              label="시작 날짜"
              value={isYmd(from) ? from : ''}
              onChange={(v) => update({ period: 'custom', from: v || null })}
            />
            <span aria-hidden="true" className="text-caption text-fg-muted">
              ~
            </span>
            <DateField
              label="끝 날짜"
              alignRight
              value={isYmd(to) ? to : ''}
              onChange={(v) => update({ period: 'custom', to: v || null })}
            />
          </div>
        )}
      </div>
      <Toast message={toast} onDone={clearToast} />
    </div>
  );
}
