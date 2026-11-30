// 유튜브 자막을 이 컴퓨터에서 받는다. 배포된 가공 서버는 유튜브가 막아 자막을 못 받는다 (apps/worker/processors/video.py).
// shortcut: 유튜브의 비공식 통로라 예고 없이 깨질 수 있다, 깨지면 null이 되어 가공 서버가 링크만 저장한다. 고칠 때는 youtube-transcript-api(파이썬)의 방식을 따라간다

const LANGUAGES = ['ko', 'en'];
const TIMEOUT_MS = 8000;

/** 유튜브 영상 주소에서 영상 id. 영상 주소가 아니면 null (apps/worker의 youtube_video_id와 같은 규칙) */
export function youtubeVideoId(url: string): string | null {
  let parts: URL;
  try {
    parts = new URL(url);
  } catch {
    return null;
  }
  const host = parts.hostname.replace(/^(www|m)\./, '');
  const segments = parts.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be') return segments[0] ?? null;
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (parts.pathname === '/watch') return parts.searchParams.get('v');
    if (
      segments.length >= 2 &&
      ['shorts', 'embed', 'live'].includes(segments[0])
    )
      return segments[1];
  }
  return null;
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};
const unescape = (text: string) =>
  text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? whole;
    const n =
      code[1].toLowerCase() === 'x'
        ? parseInt(code.slice(2), 16)
        : parseInt(code.slice(1), 10);
    return Number.isNaN(n) ? whole : String.fromCodePoint(n);
  });

/** 자막 XML의 <text> 글만 줄바꿈으로 잇는다. 글은 두 번 감싸져 온다 (&amp;#39;) */
export function transcriptText(xml: string): string {
  return [...xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)]
    .map((m) =>
      unescape(unescape(m[1]))
        .replace(/<[^>]*>/g, '')
        .trim(),
    )
    .filter(Boolean)
    .join('\n');
}

interface CaptionTrack {
  baseUrl: string;
  languageCode: string;
}

/** 유튜브 영상의 자막 글. 유튜브 영상이 아니거나 자막이 없거나 실패하면 null (저장은 막지 않는다) */
export async function fetchTranscript(url: string): Promise<string | null> {
  const id = youtubeVideoId(url);
  if (!id) return null;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const page = await fetch(
      `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
      { signal, headers: { 'Accept-Language': 'ko,en' } },
    );
    const key = (await page.text()).match(
      /"INNERTUBE_API_KEY":\s*"([a-zA-Z0-9_-]+)"/,
    )?.[1];
    if (!key) return null;

    const player = await fetch(
      `https://www.youtube.com/youtubei/v1/player?key=${key}`,
      {
        signal,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: {
            client: { clientName: 'ANDROID', clientVersion: '20.10.38' },
          },
          videoId: id,
        }),
      },
    );
    const tracks: CaptionTrack[] =
      (await player.json())?.captions?.playerCaptionsTracklistRenderer
        ?.captionTracks ?? [];
    // 한국어, 영어, 없으면 있는 것 중 첫 번째
    const track =
      LANGUAGES.map((l) => tracks.find((t) => t.languageCode === l)).find(
        Boolean,
      ) ?? tracks[0];
    if (!track) return null;

    const xml = await fetch(track.baseUrl.replace('&fmt=srv3', ''), { signal });
    if (!xml.ok) return null;
    return transcriptText(await xml.text()) || null;
  } catch {
    return null;
  }
}
