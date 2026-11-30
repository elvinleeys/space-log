'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GuideSpot } from '../model/types';

const FLY = 'left 900ms var(--ease-press), top 900ms var(--ease-press)';
// 시안 sparks [x, y, 크기, 늦춤]: 반짝임마다 길이가 0.25s씩 길다
const SPARKS = [
  'left-[8px] top-[10px] size-[3px] animate-[twinkle_1.6s_ease-in-out_0s_infinite]',
  'left-[36px] top-[8px] size-[2px] animate-[twinkle_1.85s_ease-in-out_0.7s_infinite]',
  'left-[40px] top-[30px] size-[3px] animate-[twinkle_2.1s_ease-in-out_1.3s_infinite]',
  'left-[12px] top-[36px] size-[2px] animate-[twinkle_2.35s_ease-in-out_1.9s_infinite]',
  'left-[24px] top-[2px] size-[2px] animate-[twinkle_2.6s_ease-in-out_2.4s_infinite]',
  'left-[4px] top-[24px] size-[2px] animate-[twinkle_2.85s_ease-in-out_0.4s_infinite]',
];

/**
 * 우주먼지 길잡이 (시안 '우주먼지 길잡이', 화면정의서 F-20). spot이 생기면 물어보기 버튼(home)에서 그 자리로
 * 0.9초 동안 날아가고, spot이 사라지면 물어보기 버튼으로 돌아온 뒤 사라진다.
 * 위치는 매번 바뀌는 화면 좌표라 JSX style 대신 ref로 바꾼다 (Space 엔진과 같은 방식)
 */
export function GuideOrb({
  spot,
  home,
}: {
  spot: GuideSpot | null;
  /** 물어보기 버튼 가운데 (출발·돌아올 자리) */
  home: () => { x: number; y: number } | null;
}) {
  const el = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const homeRef = useRef(home);
  homeRef.current = home;

  useEffect(() => {
    if (spot) setShown(true);
  }, [spot]);

  // 날아가기: 그려진 뒤 출발 자리(물어보기 버튼)에 놓고, 60ms 뒤 목표로 (시안)
  useLayoutEffect(() => {
    const s = el.current?.style;
    if (!spot || !shown || !s) return;
    const from = homeRef.current() ?? spot;
    s.transition = 'none';
    s.left = `${from.x}px`;
    s.top = `${from.y}px`;
    const t = setTimeout(() => {
      s.transition = FLY;
      s.left = `${spot.x}px`;
      s.top = `${spot.y}px`;
    }, 60);
    return () => clearTimeout(t);
  }, [spot, shown]);

  // 돌아오기: spot이 사라지면 물어보기 버튼으로 날아온 뒤 숨긴다
  useEffect(() => {
    if (spot || !shown) return;
    const s = el.current?.style;
    const to = homeRef.current();
    if (s && to) {
      s.transition = FLY;
      s.left = `${to.x}px`;
      s.top = `${to.y}px`;
    }
    const t = setTimeout(() => setShown(false), 950);
    return () => clearTimeout(t);
  }, [spot, shown]);

  if (!shown) return null;
  return (
    <span
      ref={el}
      aria-hidden="true"
      data-guide-orb
      className="pointer-events-none fixed z-[43] -mt-6 -ml-6 block size-12"
    >
      <i className="absolute -inset-3.5 block animate-glow-slow rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.5)_0%,rgba(255,255,255,0.16)_38%,rgba(255,255,255,0)_70%)]" />
      <i className="absolute inset-2.5 block animate-glow-fast rounded-full bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,0.85)_35%,rgba(255,255,255,0)_72%)]" />
      <span className="absolute inset-0 block animate-glow-spin">
        {SPARKS.map((c) => (
          <i
            key={c}
            className={`absolute block rounded-full bg-fg shadow-[0_0_6px_1px_rgba(255,255,255,0.9)] ${c}`}
          />
        ))}
      </span>
    </span>
  );
}
