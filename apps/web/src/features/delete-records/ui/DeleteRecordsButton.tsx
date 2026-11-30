'use client';

import { Trash2 } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { TipBubble } from '@/shared/ui/TipBubble';
import { deleteRecords, purgeRecords } from '../api/deleteRecords';

/**
 * 기록 지우기 (screens/06-record-list.md): 두 번 누른다. 브라우저 확인 창은 쓰지 않는다.
 * 고른 게 없으면 아이콘만, 누르면 안내 말풍선. 고르면 '삭제' → 누르면 같은 자리 'n개 지우기' → 한 번 더 누르면 지운다.
 * armed(지우기 대기)는 부르는 쪽이 갖고 있어 '취소'로 되돌릴 수 있다.
 * 보통은 휴지통으로 옮기고, purge(휴지통 화면)면 '완전 삭제' → 'n개 완전히 지우기'로 완전히 지운다
 */
export function DeleteRecordsButton({
  ids,
  armed,
  onArm,
  onDone,
  onError,
  purge = false,
}: {
  ids: string[];
  armed: boolean;
  onArm: (armed: boolean) => void;
  onDone: () => void;
  onError: (message: string) => void;
  purge?: boolean;
}) {
  const [tip, setTip] = useState(false);
  const [pending, start] = useTransition();
  const n = ids.length;

  useEffect(() => {
    if (!tip) return;
    const t = setTimeout(() => setTip(false), 2200);
    return () => clearTimeout(t);
  }, [tip]);

  const click = () => {
    if (!n) return setTip(true);
    if (!armed) return onArm(true);
    start(async () => {
      const res = await (purge ? purgeRecords : deleteRecords)(ids);
      if (res.ok) onDone();
      else onError(res.message);
    });
  };

  return (
    <div className="relative z-20 flex-none">
      <button
        type="button"
        onClick={click}
        disabled={pending}
        aria-label={
          n
            ? `선택한 기록 ${n}개 ${purge ? '완전히 ' : ''}지우기`
            : '기록 지우기'
        }
        title={n ? undefined : '지울 기록을 체크해 주세요'}
        className={`flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-full border text-small font-semibold whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 disabled:opacity-60 ${
          armed
            ? 'border-danger bg-danger px-3.5 text-fg'
            : n
              ? 'border-line-control px-3.5 text-danger hover:bg-hover'
              : 'border-line-control text-fg-soft hover:bg-hover'
        }`}
      >
        <Trash2
          aria-hidden="true"
          className={`size-[15px] flex-none ${n ? 'text-fg' : ''}`}
        />
        {n > 0 &&
          (armed
            ? `${n}개 ${purge ? '완전히 ' : ''}지우기`
            : purge
              ? '완전 삭제'
              : '삭제')}
      </button>
      {tip && <TipBubble>지울 기록을 먼저 체크해 주세요</TipBubble>}
    </div>
  );
}
