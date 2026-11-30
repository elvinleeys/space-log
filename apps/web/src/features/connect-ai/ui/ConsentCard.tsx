import { CircleAlert } from 'lucide-react';
import { decideConsent } from '../api/consent';
import { AiAbilities } from './AiAbilities';
import { primaryBtn, textBtn } from './Dialog';

/**
 * 동의 화면 카드 (/oauth/consent): Claude 등이 내 기록에 연결하려 할 때 [허용]/[거절]을 묻는다.
 * 연결 창과 같은 카드 모양·안내를 쓴다
 */
export function ConsentCard({
  id,
  clientName,
  email,
  failed,
}: {
  id: string;
  clientName: string;
  email: string;
  /** 직전 [허용]/[거절] 처리가 실패했으면 다시 누르게 알린다 */
  failed: boolean;
}) {
  return (
    <form
      action={decideConsent}
      className="flex w-full max-w-[440px] flex-col gap-4 rounded-window border border-line-strong bg-dialog px-8 py-7"
    >
      <input type="hidden" name="authorization_id" value={id} />
      <span className="text-body-lg font-semibold text-pretty break-keep">
        ‘{clientName}’ 연결을 허용할까요?
      </span>
      <p className="text-caption text-pretty break-keep">
        허용하면 이 앱이 내 Spacelog 기록을 다룰 수 있어요.
      </p>
      <AiAbilities />
      <p className="text-small text-fg-muted">
        로그인한 계정: <span className="font-semibold text-fg">{email}</span>
      </p>
      {failed && (
        <p
          role="alert"
          className="flex gap-2 rounded-[12px] border border-error-line bg-error-surface px-3.5 py-3 text-small text-error"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 flex-none" />
          처리하지 못했어요. 다시 눌러 주세요.
        </p>
      )}
      <div className="flex justify-end gap-1 pt-2">
        <button type="submit" name="decision" value="deny" className={textBtn}>
          거절
        </button>
        <button
          type="submit"
          name="decision"
          value="allow"
          className={primaryBtn}
        >
          허용
        </button>
      </div>
    </form>
  );
}
