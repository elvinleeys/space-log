'use client';

import { Logo } from '@space-log/ui';
import { useEffect, useState } from 'react';

/** 표지를 보여 주는 시간과 흐려지며 사라지는 시간 */
const SHOW_MS = 5000; // 발표 시연에 맞춘 길이
const FADE_MS = 800;
// 같은 탭에서는 한 번만 보여 준다
const SEEN_KEY = 'spacelog:landing-cover-seen';

type Phase = 'show' | 'leave' | 'gone';

/**
 * 랜딩 앞에 잠깐 보이는 표지 (시안 docs/design/landing-cover). 어떤 화면 비율이든 화면을 가득 채운다:
 * 1920 폭 기준 크기를 vw·vh로 바꾸고 너무 작아지지 않게 최솟값을 둔다 (시안 값 그대로)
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
      className={`fixed inset-0 z-[60] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-space bg-[url(/landing/cover/stars.svg)] bg-cover bg-center p-6 leading-[1.3] font-semibold transition-opacity duration-[800ms] motion-reduce:transition-none ${phase === 'leave' ? 'pointer-events-none opacity-0' : ''}`}
    >
      {/* 행성: 오른쪽 위에 걸쳐 둔다. 폭은 1920 기준 900px, 폭·높이 중 작은 쪽을 따른다 */}
      <img
        src="/landing/planet-ring.webp"
        alt=""
        className="absolute top-[calc(clamp(220px,min(46.875vw,83.33vh),900px)*-0.1667)] right-[calc(clamp(220px,min(46.875vw,83.33vh),900px)*-0.3111)] z-[1] h-auto w-[clamp(220px,min(46.875vw,83.33vh),900px)] max-w-none animate-float-slow motion-reduce:animate-none"
      />
      <h1 className="relative z-[2]">
        <Logo className="h-auto w-[clamp(240px,50.23vw,964.5px)]" />
      </h1>
      <p className="relative z-[2] mt-[clamp(16px,3.54vw,68px)] text-center text-[clamp(16px,2.083vw,40px)] tracking-[-0.02em] break-keep text-[rgba(255,255,255,0.68)]">
        기억나는 대로 꺼내 쓰는, 나만의 기록 우주
      </p>
      {/* 우주인: 왼쪽, 부제 높이쯤. 760px 미만은 로고·부제와 겹치지 않게 왼쪽 아래로. 행성과 다른 박자로 떠다닌다 */}
      <img
        src="/space/characters/astronaut-front-fly-tilt-2.webp"
        alt=""
        className="absolute bottom-[10%] left-[8vw] z-[3] h-auto w-[clamp(110px,min(14.58vw,25.93vh),280px)] max-w-none animate-float [animation-delay:-2s] motion-reduce:animate-none compact:top-[51.85%] compact:bottom-auto compact:left-[9.9vw]"
      />
    </div>
  );
}
