'use client';

import { useCallback, useEffect, useState } from 'react';
import { CARDS } from '../model/content';
import { LandingCover } from './LandingCover';
import { SceneCard } from './SceneCard';

/** 장면이 바뀌는 간격 (시안 2.6초) */
const SCENE_MS = 2600;

type Turn = { card: number; scene: number };

/**
 * 시안의 차례: 카드 1의 장면을 끝까지 보여 주고 카드 2, 3으로 넘어간다.
 * 마우스를 올린 카드가 있으면 그 카드의 장면만 반복한다
 */
export function nextTurn(t: Turn, hover: number): Turn {
  if (t.scene + 1 < CARDS[t.card].scenes.length)
    return { card: t.card, scene: t.scene + 1 };
  if (hover >= 0) return { card: t.card, scene: 0 };
  return { card: (t.card + 1) % CARDS.length, scene: 0 };
}

/** 표지(LandingCover)가 사라진 뒤에 카드 1의 첫 장면부터 차례를 시작한다 */
export function SceneCards() {
  const [turn, setTurn] = useState<Turn>({ card: 0, scene: 0 });
  const [hover, setHover] = useState(-1);
  const [running, setRunning] = useState(false);
  const start = useCallback(() => setRunning(true), []);

  // 차례가 바뀔 때마다 시계를 다시 맞춘다 (마우스를 올린 카드가 바로 2.6초를 다 쓰게)
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      // 보이지 않는 탭에서는 넘기지 않는다
      if (!document.hidden) setTurn((t) => nextTurn(t, hover));
      else setTurn((t) => ({ ...t }));
    }, SCENE_MS);
    return () => clearTimeout(timer);
  }, [turn, hover, running]);

  return (
    // 장면 그림이 960px이라, 한 줄로 쌓일 때 너무 넓어지면 그림이 늘어나 흐려진다
    <div className="mx-auto grid w-full max-w-[480px] gap-10 wide:max-w-none wide:grid-cols-3 wide:gap-6">
      <LandingCover onDone={start} />
      {CARDS.map((card, i) => (
        <SceneCard
          key={card.key}
          card={card}
          active={turn.card === i}
          scene={turn.scene}
          onEnter={() => {
            setHover(i);
            // 다른 카드로 옮겨 오면 첫 장면부터
            setTurn((t) => (t.card === i ? t : { card: i, scene: 0 }));
          }}
          onLeave={() => setHover(-1)}
        />
      ))}
    </div>
  );
}
