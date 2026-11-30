'use client';

import { Logo } from '@space-log/ui';
import { useEffect, useState } from 'react';

/** 표지를 보여 주는 시간과 흐려지며 사라지는 시간 */
const SHOW_MS = 2000;
const FADE_MS = 800;
// 같은 탭에서는 한 번만 보여 준다
const SEEN_KEY = 'spacelog:landing-cover-seen';

type Phase = 'show' | 'leave' | 'gone';

/**
 * 랜딩 앞에 잠깐 보이는 표지 (시안 docs/design/landing-cover). 1920×1080 장표를
 * 화면에 맞춰 줄이고 늘린다: 위치·크기는 시안 값을 장표에 대한 %로, 글자는 장표 폭(cqw)으로 옮겼다.
 * 시안은 장표 밖을 회색(#111)으로 두지만, 웹에서는 휴대폰 세로 화면에서 띠가 보이지 않게 검은색으로 이었다
 */
export function LandingCover({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('show');

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === '1';
    } catch {
      // 저장소를 쓸 수 없으면 매번 보여 준다
    }
    if (seen) {
      setPhase('gone');
      return;
    }
    const timer = setTimeout(() => setPhase('leave'), SHOW_MS);
    const skip = () => setPhase('leave');
    window.addEventListener('keydown', skip);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', skip);
    };
  }, []);

  useEffect(() => {
    if (phase === 'gone') return onDone();
    if (phase !== 'leave') return;
    // 본 것으로 적는 일은 사라질 때 한다 (개발 모드는 처음 효과를 두 번 실행해서, 시작할 때 적으면 곧바로 건너뛴다)
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // 저장소를 쓸 수 없으면 다음에도 보여 준다
    }
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const timer = setTimeout(() => setPhase('gone'), reduce ? 0 : FADE_MS);
    return () => clearTimeout(timer);
  }, [phase, onDone]);

  if (phase === 'gone') return null;
  return (
    <div
      aria-hidden="true"
      onClick={() => setPhase('leave')}
      className={`fixed inset-0 z-[60] grid cursor-pointer place-items-center bg-space transition-opacity duration-[800ms] motion-reduce:transition-none ${phase === 'leave' ? 'pointer-events-none opacity-0' : ''}`}
    >
      <div className="@container relative aspect-[16/9] w-[min(100vw,calc(100dvh*16/9))] overflow-hidden bg-space">
        <img
          src="/landing/cover/stars.svg"
          alt=""
          className="absolute top-[0.297%] left-[0.158%] h-[99.38%] w-[97.48%] max-w-none"
        />
        <img
          src="/landing/planet-ring.webp"
          alt=""
          className="absolute top-[-13.89%] left-[67.71%] h-[55.56%] w-[46.875%] max-w-none object-contain"
        />
        <Logo className="absolute top-[30.56%] left-[24.88%] h-[26.11%] w-[50.23%]" />
        <p className="absolute top-[62.96%] left-1/2 w-[62.5%] -translate-x-1/2 text-center text-[2.083cqw] leading-[1.3] font-semibold tracking-[-0.02em] text-[rgba(255,255,255,0.68)]">
          기억나는 대로 꺼내 쓰는, 나만의 기록 우주
        </p>
        <img
          src="/space/characters/astronaut-front-fly-tilt-2.webp"
          alt=""
          className="absolute top-[51.85%] left-[9.896%] h-[28.33%] w-[14.583%] max-w-none object-contain"
        />
      </div>
    </div>
  );
}
