import 'server-only';
import { headers } from 'next/headers';

/** 지금 요청의 사이트 주소 (예: http://127.0.0.1:3000). OAuth·메일 링크의 돌아올 주소를 만들 때 쓴다 */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? '127.0.0.1:3000';
  const proto =
    h.get('x-forwarded-proto') ??
    (host.startsWith('127.0.0.1') || host.startsWith('localhost')
      ? 'http'
      : 'https');
  return `${proto}://${host}`;
}
