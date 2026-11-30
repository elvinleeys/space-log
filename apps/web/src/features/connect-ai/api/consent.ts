'use server';

import { redirect } from 'next/navigation';
import { createSessionClient } from '@/shared/api/supabase/server';

export type ConsentRequest =
  | { kind: 'ask'; id: string; clientName: string; email: string }
  /** 이미 허용한 앱이면 바로 돌려보낼 주소 */
  | { kind: 'redirect'; url: string }
  /** 주소가 잘못됐거나 요청이 만료됨 */
  | { kind: 'invalid' };

/**
 * 동의 화면(/oauth/consent?authorization_id=…)이 보여 줄 연결 요청.
 * Supabase OAuth 서버가 Claude 등의 로그인 요청을 이 화면으로 보낸다. 로그인은 proxy가 먼저 받는다
 */
export async function loadConsent(id: unknown): Promise<ConsentRequest> {
  if (typeof id !== 'string' || !id) return { kind: 'invalid' };
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (error || !data) {
    if (error) console.error('[loadConsent] 요청 조회 실패:', error.message);
    return { kind: 'invalid' };
  }
  if (!('authorization_id' in data))
    return { kind: 'redirect', url: data.redirect_url };
  return {
    kind: 'ask',
    id: data.authorization_id,
    clientName: data.client.name || '이름 없는 앱',
    email: data.user.email,
  };
}

/** [허용] / [거절]: 결과를 Supabase에 알리고 요청한 앱으로 돌려보낸다 */
export async function decideConsent(formData: FormData): Promise<void> {
  const id = String(formData.get('authorization_id') ?? '');
  const allow = formData.get('decision') === 'allow';
  const supabase = await createSessionClient();
  const { data, error } = allow
    ? await supabase.auth.oauth.approveAuthorization(id, {
        skipBrowserRedirect: true,
      })
    : await supabase.auth.oauth.denyAuthorization(id, {
        skipBrowserRedirect: true,
      });
  if (error || !data?.redirect_url) {
    console.error('[decideConsent] 처리 실패:', error?.message);
    redirect(
      `/oauth/consent?authorization_id=${encodeURIComponent(id)}&failed=1`,
    );
  }
  redirect(data.redirect_url);
}
