import { Logo } from '@space-log/ui';
import { redirect } from 'next/navigation';
import { ConsentCard, loadConsent } from '@/features/connect-ai';

type SearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

/**
 * AI 연결 동의 화면. Supabase OAuth 서버가 Claude 등의 로그인 요청을 ?authorization_id=와 함께 보낸다.
 * 로그인 전이면 proxy가 로그인 화면을 거쳐 다시 이리로 보낸다. 이미 허용한 앱이면 바로 돌려보낸다
 */
export async function OAuthConsentPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const request = await loadConsent(first(params.authorization_id));
  if (request.kind === 'redirect') redirect(request.url);

  return (
    <main className="fixed inset-0 flex overflow-auto bg-space p-6">
      <div className="m-auto flex w-full flex-col items-center gap-8">
        <h1 className="flex justify-center">
          <Logo className="h-10 w-auto" />
        </h1>
        {request.kind === 'ask' ? (
          <ConsentCard
            id={request.id}
            clientName={request.clientName}
            email={request.email}
            failed={first(params.failed) === '1'}
          />
        ) : (
          <div className="flex w-full max-w-[440px] flex-col gap-2 rounded-window border border-line-strong bg-dialog px-8 py-7 text-center">
            <span className="text-body-lg font-semibold">
              연결 요청을 찾지 못했어요
            </span>
            <p className="text-caption text-pretty break-keep text-fg-muted">
              요청이 만료됐을 수 있어요. 연결하려던 앱(Claude 등)에서 [연결]을
              다시 눌러 주세요.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
