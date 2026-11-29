'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '@/shared/ui/Button';
import { GoogleLogo } from '@/shared/ui/GoogleLogo';
import { LoadingDots } from '@/shared/ui/LoadingDots';
import { signInWithGoogle } from '../api/signInWithGoogle';

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <>
      <Button type="submit" variant="google" disabled={pending}>
        <GoogleLogo />
        {label}
      </Button>
      {pending && (
        <p
          role="status"
          className="flex items-center justify-center gap-1 text-small text-field-hint"
        >
          <LoadingDots />
          Google 창에서 로그인을 마쳐 주세요
        </p>
      )}
    </>
  );
}

/** Google로 계속하기 (시안 A1·A2) */
export function GoogleLoginButton({
  next,
  label = 'Google로 계속하기',
}: {
  next: string;
  label?: string;
}) {
  return (
    <form action={signInWithGoogle} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <SubmitButton label={label} />
    </form>
  );
}
