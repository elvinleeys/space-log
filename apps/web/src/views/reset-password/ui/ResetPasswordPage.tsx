import { Logo } from '@space-log/ui';
import { redirect } from 'next/navigation';
import { NewPasswordForm } from '@/features/reset-password';
import { createSessionClient } from '@/shared/api/supabase/server';

/** 재설정 메일 링크로 들어오는 새 비밀번호 화면 (시안 없음: 로그인 화면 틀과 회원가입 비밀번호 칸을 씀) */
export async function ResetPasswordPage() {
  // /auth/callback이 링크의 code를 세션으로 바꿔 둔다. 세션이 없으면 링크가 만료됐거나 잘못된 것
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/login?reason=link-expired');

  return (
    <main className="fixed inset-0 flex overflow-auto bg-space p-6">
      <div className="m-auto flex w-full max-w-auth flex-col gap-10">
        <header className="flex flex-col gap-3 text-center">
          <h1 className="flex justify-center">
            <Logo className="h-12 w-auto narrow:h-14" />
          </h1>
          <p className="text-row text-field-hint">새 비밀번호를 정해 주세요</p>
        </header>
        <NewPasswordForm />
      </div>
    </main>
  );
}
