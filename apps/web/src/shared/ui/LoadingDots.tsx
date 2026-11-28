const DELAYS = [
  '[animation-delay:0s]',
  '[animation-delay:0.15s]',
  '[animation-delay:0.3s]',
];

interface LoadingDotsProps {
  /** 점 색 클래스. 흰 버튼 안은 bg-ink */
  className?: string;
}

/** 진행 중 점 3개 깜빡임 (1s, 점마다 0.15s 늦게) */
export function LoadingDots({ className = 'bg-fg/80' }: LoadingDotsProps) {
  return (
    <span aria-hidden className="ml-0.5 inline-flex items-center gap-[3px]">
      {DELAYS.map((delay) => (
        <i
          key={delay}
          className={`size-1 animate-dot rounded-full ${delay} ${className}`}
        />
      ))}
    </span>
  );
}
