'use client';

import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  addMonths,
  calendarDays,
  dateFieldLabel,
  todayYmd,
} from '@/shared/lib/period';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

const textBtn =
  'h-8 rounded-full px-3 text-caption text-link hover:bg-selected';

/** 직접 지정 날짜 칸 + 달력 팝업 (시안 '날짜 고르기'). value는 YYYY-MM-DD 또는 '' */
export function DateField({
  label,
  value,
  onChange,
  alignRight = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  /** 오른쪽 칸: 달력을 칸 오른쪽 끝에 맞춰 연다 (화면 밖으로 나가지 않게) */
  alignRight?: boolean;
}) {
  // 펼친 달 (YYYY-MM). null이면 닫힘
  const [month, setMonth] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const today = todayYmd();

  // 바깥을 누르거나 Esc를 누르면 닫는다 (기간 바의 backdrop-filter 때문에 fixed 덮개는 화면 전체를 덮지 못한다)
  useEffect(() => {
    if (!month) return;
    const down = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setMonth(null);
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setMonth(null);
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [month]);
  const pick = (v: string) => {
    onChange(v);
    setMonth(null);
  };

  return (
    <div ref={box} className="relative min-w-0 flex-1">
      <button
        type="button"
        aria-label={label}
        aria-expanded={month !== null}
        onClick={() =>
          setMonth((m) => (m ? null : (value || today).slice(0, 7)))
        }
        className={`flex h-10 w-full items-center gap-2 rounded-full border px-3.5 text-caption tabular-nums ${month ? 'border-focus' : 'border-card-line'}`}
      >
        <Calendar
          aria-hidden="true"
          className="size-[15px] flex-none opacity-80"
        />
        <span className={`truncate ${value ? '' : 'opacity-55'}`}>
          {value ? dateFieldLabel(value) : '연도. 월. 일'}
        </span>
      </button>

      {month && (
        <>
          <div
            role="dialog"
            aria-label="날짜 고르기"
            className={`absolute top-[calc(100%+8px)] ${alignRight ? 'right-0' : 'left-0'} z-[61] flex w-[288px] flex-col gap-2 rounded-window border border-card-line bg-popover p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.28)]`}
          >
            <div className="flex items-center gap-1 px-0.5 pb-1">
              <span className="flex-1 text-caption font-semibold">
                {Number(month.slice(0, 4))}년 {Number(month.slice(5, 7))}월
              </span>
              <button
                type="button"
                aria-label="이전 달"
                onClick={() => setMonth(addMonths(month, -1))}
                className="grid size-8 place-items-center rounded-full hover:bg-selected"
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                aria-label="다음 달"
                onClick={() => setMonth(addMonths(month, 1))}
                className="grid size-8 place-items-center rounded-full hover:bg-selected"
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {WEEK.map((w) => (
                <span
                  key={w}
                  className="grid h-7 place-items-center text-tiny text-fg-faint"
                >
                  {w}
                </span>
              ))}
              {calendarDays(month).map((d) => {
                const on = d.ymd === value;
                const isToday = d.ymd === today;
                return (
                  <button
                    key={d.ymd}
                    type="button"
                    aria-label={`${Number(d.ymd.slice(5, 7))}월 ${d.day}일`}
                    aria-pressed={on}
                    onClick={() => pick(d.ymd)}
                    className={`size-9 justify-self-center rounded-full text-caption tabular-nums transition-transform duration-200 ease-press active:scale-95 ${
                      on
                        ? 'bg-accent font-semibold text-fg'
                        : `hover:bg-selected ${d.inMonth ? 'text-fg' : 'text-fg-out'} ${isToday ? 'font-semibold shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.5)]' : ''}`
                    }`}
                  >
                    {d.day}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between pt-1">
              <button
                type="button"
                onClick={() => pick('')}
                className={textBtn}
              >
                지우기
              </button>
              <button
                type="button"
                onClick={() => pick(today)}
                className={textBtn}
              >
                오늘
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
