// 가공 서버(apps/worker/processors/video.py)가 자막을 가져올 수 있는 곳만 영상 링크로 본다 (데스크톱 classifyUrl과 같은 규칙)
const VIDEO_HOSTS = ['youtube.com', 'youtu.be'];

/** 주소 하나면 url·video, 아니면 null */
export function classifyLink(
  text: string,
): { kind: 'url' | 'video'; url: string; host: string } | null {
  const value = text.trim();
  if (!value || /\s/.test(value)) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^(www|m)\./, '');
  const video = VIDEO_HOSTS.some((v) => host === v || host.endsWith(`.${v}`));
  return { kind: video ? 'video' : 'url', url: url.href, host };
}
