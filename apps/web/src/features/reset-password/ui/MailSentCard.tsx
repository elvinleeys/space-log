'use client';

import { Clock, Inbox, MailCheck, Send } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { Button } from '@/shared/ui/Button';
import { Divider } from '@/shared/ui/Divider';
import { sendResetEmail } from '../api/sendResetEmail';

const RESEND_SECONDS = 30;

interface MailSentCardProps {
  email: string;
  onBack: () => void;
  onFailed: () => void;
}

/** 재설정 메일을 보낸 뒤 (시안 B4). 30초 뒤 다시 보낼 수 있다 */
export function MailSentCard({ email, onBack, onFailed }: MailSentCardProps) {
  const [left, setLeft] = useState(RESEND_SECONDS);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const resend = () =>
    startTransition(async () => {
      const result = await sendResetEmail(email);
      if (result.ok) setLeft(RESEND_SECONDS);
      else onFailed();
    });

  return (
    <div className="flex flex-col gap-3">
      <section className="flex flex-col gap-4 rounded-window border border-card-line bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-card bg-link-tile text-link">
            <MailCheck aria-hidden className="size-5" />
          </span>
          <h2 className="text-body-lg font-semibold">메일함을 확인해 주세요</h2>
        </div>
        <ul className="flex flex-col gap-2.5 border-t border-card-divider pt-4 text-caption leading-[1.6] text-fg-soft">
          <li className="flex gap-2">
            <Send aria-hidden className="mt-1 size-4 shrink-0 opacity-60" />
            <span className="[overflow-wrap:anywhere]">
              <strong className="font-semibold text-fg">{email}</strong>으로
              비밀번호 재설정 링크를 보냈어요.
            </span>
          </li>
          <li className="flex gap-2">
            <Clock aria-hidden className="mt-1 size-4 shrink-0 opacity-60" />
            10분 안에 링크를 눌러 새 비밀번호를 정해 주세요.
          </li>
          <li className="flex gap-2">
            <Inbox aria-hidden className="mt-1 size-4 shrink-0 opacity-60" />
            메일이 안 보이면 스팸함도 확인해 주세요.
          </li>
        </ul>
      </section>
      <p className="flex items-center justify-center">
        <button
          type="button"
          onClick={resend}
          disabled={left > 0 || pending}
          className="h-control px-1 text-caption font-semibold text-link hover:underline disabled:text-fg-pending disabled:no-underline"
        >
          {left > 0 ? `메일 다시 보내기 (${left}초 후)` : '메일 다시 보내기'}
        </button>
        <Divider />
        <Button
          variant="subtle"
          className="h-control text-caption"
          onClick={onBack}
        >
          로그인으로 돌아가기
        </Button>
      </p>
    </div>
  );
}
