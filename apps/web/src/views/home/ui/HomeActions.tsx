import { Plus } from 'lucide-react';

// shortcut: 기록 넣기(B8)·물어보기(B11)가 아직 없어 누를 수 없는 자리만 둔다, 기능을 만들면 각 feature 버튼으로 바꾼다
/** 하단 버튼: + 기록 넣기, 물어보기 (시안 '웹에서 기록 넣기', '챗봇 버튼') */
export function HomeActions() {
  return (
    <div className="fixed bottom-safe-[24px] left-1/2 z-20 flex -translate-x-1/2 gap-3">
      <button
        type="button"
        disabled
        title="기록 넣기는 준비 중이에요"
        className="flex h-11 items-center gap-2 rounded-full bg-accent px-[18px] text-caption whitespace-nowrap disabled:opacity-60"
      >
        <Plus aria-hidden="true" className="size-4" />
        <span className="font-semibold">기록 넣기</span>
        <span className="text-tiny opacity-80 max-compact:hidden">
          끌어다 놓기 · 붙여넣기
        </span>
      </button>
      <button
        type="button"
        disabled
        title="물어보기는 준비 중이에요"
        className="flex h-11 items-center gap-1.5 rounded-full border border-line-control bg-table pr-[18px] pl-1 text-caption whitespace-nowrap disabled:opacity-60"
      >
        <span
          aria-hidden="true"
          className="size-9 rounded-full bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,0.35)_30%,transparent_70%)]"
        />
        물어보기
      </button>
    </div>
  );
}
