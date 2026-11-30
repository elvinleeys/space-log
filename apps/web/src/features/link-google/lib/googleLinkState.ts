/** 계정 영역의 Google 줄 상태. hidden이면 줄을 그리지 않는다 */
export type GoogleLinkState = 'hidden' | 'linked' | 'unlinked';

/**
 * Google 연동은 이메일로 가입한 계정에만 있다 (screens/11-settings.md, 2026-11-28 결정).
 * app_metadata.provider는 가입할 때 쓴 방법이고, 연결한 계정은 identities에 쌓인다
 */
export function googleLinkState(
  user: {
    app_metadata?: { provider?: string };
    identities?: { provider: string }[];
  } | null,
): GoogleLinkState {
  if (!user || user.app_metadata?.provider !== 'email') return 'hidden';
  return user.identities?.some((i) => i.provider === 'google')
    ? 'linked'
    : 'unlinked';
}
