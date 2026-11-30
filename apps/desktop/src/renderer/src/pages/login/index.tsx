import { Logo } from '@space-log/ui';
import { useEffect, useState } from 'react';
import type { Session } from '@/features/login';
import { TEXT } from '@/shared/config';
import { ipc } from '@/shared/ipc';
import { Button, Card } from '@/shared/ui';
import { Character } from '@/widgets/character';

/** 로그인 전에는 수집 기능 대신 로그인 안내를 보여 준다. 로그인은 웹에서 한다 */
export function LoginPage({ session }: { session: Session }) {
  const waiting = session.status === 'waiting';
  const [open, setOpen] = useState(true);

  // 다른 곳을 누르면(창이 포커스를 잃으면) 안내를 닫는다. 브라우저에서 로그인하는 동안에는 '취소'가 보여야 해서 닫지 않는다
  useEffect(() => {
    if (waiting) return;
    const close = () => setOpen(false);
    window.addEventListener('blur', close);
    return () => window.removeEventListener('blur', close);
  }, [waiting]);
  return (
    <>
      {session.status !== 'loading' && (open || waiting) && (
        <Card className="flex flex-col gap-3 p-4">
          <Logo className="h-7 w-auto self-start" />
          <p className="text-ink-sub">
            {waiting ? TEXT.login.waiting : TEXT.login.guide}
          </p>
          {session.error && (
            <p className="text-ink-sub text-fine">
              {TEXT.login[session.error]}
            </p>
          )}
          {waiting ? (
            <Button size="lg" onClick={session.cancel}>
              {TEXT.login.cancel}
            </Button>
          ) : (
            <Button variant="primary" size="lg" onClick={session.login}>
              {TEXT.login.button}
            </Button>
          )}
          <button
            type="button"
            onClick={ipc.quit}
            className="text-ink-off hover:text-ink-sub text-fine self-end"
          >
            {TEXT.menu.quit}
          </button>
        </Card>
      )}
      <Character
        onClick={() => setOpen((o) => !o)}
        onHide={() => setOpen(false)}
      />
    </>
  );
}
