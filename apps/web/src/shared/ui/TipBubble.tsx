/** 버튼 아래 오른쪽 끝에 붙는 안내 말풍선 (시안: 밝은 면, 위쪽 꼬리). 부모는 relative */
export function TipBubble({ children }: { children: string }) {
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-[46px] right-0 z-30 rounded-[11px] bg-tip px-3 py-2 text-small leading-[1.3] font-semibold whitespace-nowrap text-ink"
    >
      <i
        aria-hidden="true"
        className="absolute -top-1 right-3.5 block size-[9px] rotate-45 bg-tip"
      />
      {children}
    </div>
  );
}
