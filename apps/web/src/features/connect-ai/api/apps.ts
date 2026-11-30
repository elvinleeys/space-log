'use server';

import { createSessionClient } from '@/shared/api/supabase/server';

/** 내 계정에 연결을 허용한 앱 (Supabase OAuth grant) */
export interface ConnectedApp {
  clientId: string;
  name: string;
  grantedAt: string;
}

/** 연결된 앱 목록 (최근 허용 순). 읽지 못하면 null */
export async function listConnectedApps(): Promise<ConnectedApp[] | null> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.oauth.listGrants();
  if (error) {
    console.error('[listConnectedApps] 조회 실패:', error.message);
    return null;
  }
  return (data ?? [])
    .map((g) => ({
      clientId: g.client.id,
      name: g.client.name || '이름 없는 앱',
      grantedAt: g.granted_at,
    }))
    .sort((a, b) => b.grantedAt.localeCompare(a.grantedAt));
}

/** 연결 끊기: 허용을 거두고 그 앱의 토큰을 모두 무효로 한다. 다음 요청부터 바로 거절된다 */
export async function disconnectApp(clientId: unknown): Promise<boolean> {
  if (typeof clientId !== 'string' || !clientId) return false;
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.oauth.revokeGrant({ clientId });
  if (error) console.error('[disconnectApp] 끊기 실패:', error.message);
  return !error;
}
