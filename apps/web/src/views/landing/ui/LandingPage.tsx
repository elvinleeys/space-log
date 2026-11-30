import { Logo } from '@space-log/ui';
import { InstallButton } from '@/features/install-desktop';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { CARDS, SERVICE_NOTE } from '../model/content';
import { SceneCard } from './SceneCard';

const outlineBtn =
  'flex h-11 items-center justify-center gap-2 rounded-full border border-field-line px-5 text-[15px] whitespace-nowrap transition-[transform,background-color,border-color] duration-200 ease-press hover:border-[rgba(255,255,255,0.6)] hover:bg-[rgba(255,255,255,0.12)] active:scale-95';
const primaryBtn =
  'flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-[22px] text-[15px] font-semibold whitespace-nowrap text-fg transition-transform duration-200 ease-press active:scale-95';

/**
 * 랜딩 페이지 (시안 docs/design/spacelog-landing.html, 화면정의서 F-27).
 * 로그인하지 않은 사람이 첫 주소에 오면 보인다 (proxy.ts).
 * 시안과 다른 점: 좁은 화면은 카드를 넘기지 않고 세로로 쌓는다
 */
export function LandingPage() {
  return (
    <div className="relative flex min-h-dvh flex-col gap-10 overflow-x-hidden bg-space bg-[url(/landing/bg.jpg)] bg-cover bg-center px-5 pt-5 pb-28 wide:gap-16 wide:px-10 wide:pt-8 wide:pb-12">
      {/* 꾸밈 그림 (넓은 화면에서만) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden max-wide:hidden"
      >
        <img
          src="/landing/planet-ring.webp"
          alt=""
          className="absolute top-[70px] -right-10 h-auto w-[150px]"
        />
        <img
          src="/landing/planet-small.webp"
          alt=""
          className="absolute top-[120px] left-[7%] size-11 opacity-70"
        />
        <img
          src="/space/planets/planet-earth.webp"
          alt=""
          className="absolute -right-[90px] -bottom-[110px] size-[260px]"
        />
      </div>

      <header className="relative mx-auto flex min-h-12 w-full max-w-[1200px] flex-none items-center justify-between gap-4">
        <Logo className="h-8 w-auto wide:h-9" />
        <div className="flex items-center gap-2.5 max-wide:hidden">
          <InstallButton className={outlineBtn} openOnHash />
          <Link href="/login" className={primaryBtn}>
            웹으로 시작하기
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </header>

      <main className="relative mx-auto flex w-full max-w-[1200px] flex-1 flex-col justify-center gap-5">
        <h1 className="sr-only">
          Spacelog: 흩어진 기록을 한곳에 저장하고 필요할 때 찾는 개인 기록
          서비스
        </h1>
        <div className="grid gap-10 wide:grid-cols-3 wide:gap-6">
          {CARDS.map((card) => (
            <SceneCard key={card.key} card={card} />
          ))}
        </div>
        <p className="mt-6 text-center text-small leading-[1.5] text-[rgba(255,255,255,0.56)]">
          {SERVICE_NOTE}
        </p>
      </main>

      {/* 좁은 화면: 두 버튼을 아래에 붙여 둔다 (시안) */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 bg-[rgba(0,0,0,0.72)] px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-[20px] wide:hidden">
        <InstallButton className={`${outlineBtn} h-12 min-w-0 flex-1 px-3`} />
        <Link
          href="/login"
          className={`${primaryBtn} h-12 min-w-0 flex-1 px-3`}
        >
          웹으로 시작하기
        </Link>
      </div>
    </div>
  );
}
