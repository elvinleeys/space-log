'use client';

import {
  Code,
  FileText,
  Image as ImageIcon,
  Inbox,
  Link as LinkIcon,
  MessageCircle,
  Search,
  StickyNote,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CardKey, LandingCard } from '../model/content';

const TITLE_ICON: Record<CardKey, LucideIcon> = {
  save: Inbox,
  find: Search,
  ask: MessageCircle,
};

// 저장할 수 있는 형식 (쉽게 저장 카드 아래)
const FORMATS: { label: string; icon: LucideIcon }[] = [
  { label: '메모', icon: StickyNote },
  { label: '문서', icon: FileText },
  { label: '이미지', icon: ImageIcon },
  { label: '링크', icon: LinkIcon },
  { label: 'HTML', icon: Code },
];

/** 장면이 바뀌는 간격 (시안 2.6초) */
const SCENE_MS = 2600;

/**
 * 랜딩의 기능 카드. 장면 그림을 겹쳐 두고 차례로 보여 준다.
 * 시안은 카드 1 → 2 → 3 차례로 돌지만, 여기서는 카드마다 따로 돈다 (단순하게)
 */
export function SceneCard({ card }: { card: LandingCard }) {
  const [scene, setScene] = useState(0);
  const count = card.scenes.length;

  useEffect(() => {
    const timer = setInterval(() => {
      // 보이지 않는 탭에서는 넘기지 않는다
      if (!document.hidden) setScene((s) => (s + 1) % count);
    }, SCENE_MS);
    return () => clearInterval(timer);
  }, [count]);

  const Icon = TITLE_ICON[card.key];
  return (
    <article className="flex min-w-0 flex-col gap-5">
      <div
        aria-hidden="true"
        className="relative aspect-[16/10] w-full overflow-hidden rounded-window border border-[rgba(255,255,255,0.1)] bg-[#111]"
      >
        {card.scenes.map((label, i) => (
          <div
            key={label}
            className={`absolute inset-0 transition-opacity duration-[600ms] ${i === scene ? 'opacity-100' : 'opacity-0'}`}
          >
            {/* 장면 그림은 시안에서 꺼낸 작은 jpg라 next/image 최적화 없이 그대로 쓴다 */}
            <img
              src={`/landing/${card.key}-${i + 1}.jpg`}
              alt=""
              loading={i === 0 ? 'eager' : 'lazy'}
              className="absolute inset-0 size-full bg-space object-cover"
            />
            <span className="absolute bottom-3 left-3 inline-flex h-7 items-center gap-2 rounded-full bg-[rgba(0,0,0,0.72)] px-3 text-small font-semibold whitespace-nowrap backdrop-blur-[20px]">
              <span className="font-normal text-[rgba(255,255,255,0.56)]">
                {i + 1}
              </span>
              {label}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <span className="text-small leading-none tracking-[0.02em] whitespace-nowrap text-[rgba(255,255,255,0.56)]">
            {card.where}
          </span>
          <h2 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-[-0.01em] whitespace-nowrap">
            <Icon aria-hidden="true" className="size-5 opacity-85" />
            {card.title}
          </h2>
        </div>
        <p className="text-[15px] leading-[1.55] text-pretty break-keep text-[rgba(255,255,255,0.72)]">
          {card.body}
        </p>
        {card.key === 'save' && (
          <ul
            aria-label="저장할 수 있는 형식"
            className="mt-2 flex flex-wrap items-start gap-2"
          >
            {FORMATS.map(({ label, icon: FormatIcon }) => (
              <li
                key={label}
                className="flex w-11 flex-none flex-col items-center gap-1.5"
              >
                <span className="grid size-9 place-items-center rounded-row bg-hover">
                  <FormatIcon
                    aria-hidden="true"
                    className="size-[18px] opacity-80"
                  />
                </span>
                <span className="text-[12px] leading-none whitespace-nowrap text-[rgba(255,255,255,0.64)]">
                  {label}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
