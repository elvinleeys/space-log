'use client';

import { useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { GoogleLogo } from '@/shared/ui/GoogleLogo';
import { linkGoogle } from '../api/linkGoogle';
import { unlinkGoogle } from '../api/unlinkGoogle';

const btn =
  'h-8 flex-none rounded-full bg-secondary px-3 text-small font-semibold whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 disabled:opacity-50';

function LinkButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={btn}>
      연동하기
    </button>
  );
}

/** 계정 영역의 Google 줄: '연동하기' 또는 '연동 해제' 하나만 보인다 (screens/11-settings.md) */
export function GoogleLinkRow({
  linked,
  onToast,
}: {
  linked: boolean;
  onToast: (message: string) => void;
}) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <span className="grid size-8 flex-none place-items-center rounded-full bg-fg">
        <GoogleLogo />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-caption font-semibold">Google 로그인</span>
        {!linked && (
          <span className="text-small text-fg-muted">연동되지 않았어요</span>
        )}
      </span>
      {linked ? (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await unlinkGoogle();
              onToast(
                res.ok
                  ? 'Google 연동을 해제했어요'
                  : 'Google 연동을 해제하지 못했어요',
              );
            })
          }
          className={btn}
        >
          연동 해제
        </button>
      ) : (
        <form action={linkGoogle}>
          <LinkButton />
        </form>
      )}
    </div>
  );
}
