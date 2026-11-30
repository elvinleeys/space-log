import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchTranscript, transcriptText, youtubeVideoId } from './transcript';

afterEach(() => vi.unstubAllGlobals());

const XML =
  '<?xml version="1.0"?><transcript>' +
  '<text start="1" dur="2">[♪♪♪]</text>' +
  '<text start="3" dur="2">We&amp;#39;re no &lt;i&gt;strangers&lt;/i&gt; to love</text>' +
  '<text start="5" dur="1"> </text></transcript>';

/** 영상 페이지 → 자막 목록 → 자막 XML 순서로 답하는 가짜 유튜브 */
function stubYoutube(tracks: unknown[], xmlStatus = 200) {
  const fetchMock = vi.fn(async (url: string | URL, _init?: RequestInit) => {
    const u = String(url);
    if (u.includes('/watch')) return new Response('"INNERTUBE_API_KEY": "k1"');
    if (u.includes('/youtubei/'))
      return Response.json({
        captions: {
          playerCaptionsTracklistRenderer: { captionTracks: tracks },
        },
      });
    return new Response(XML, { status: xmlStatus });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('youtubeVideoId', () => {
  it('유튜브 영상 주소에서 id를 뽑는다', () => {
    for (const url of [
      'https://www.youtube.com/watch?v=abc123XYZ_-&t=10',
      'https://m.youtube.com/watch?v=abc123XYZ_-',
      'https://youtu.be/abc123XYZ_-?si=x',
      'https://www.youtube.com/shorts/abc123XYZ_-',
      'https://www.youtube.com/embed/abc123XYZ_-',
      'https://www.youtube.com/live/abc123XYZ_-',
    ])
      expect(youtubeVideoId(url)).toBe('abc123XYZ_-');
  });

  it('영상 주소가 아니면 null', () => {
    for (const url of [
      'https://vimeo.com/123',
      'https://www.youtube.com/@channel',
      'not a url',
    ])
      expect(youtubeVideoId(url)).toBeNull();
  });
});

describe('transcriptText', () => {
  it('글만 줄바꿈으로 잇고, 두 번 감싼 글자와 꾸밈 표시를 푼다', () => {
    expect(transcriptText(XML)).toBe("[♪♪♪]\nWe're no strangers to love");
  });
});

describe('fetchTranscript', () => {
  it('한국어, 영어, 첫 번째 순으로 자막을 골라 글을 돌려준다', async () => {
    const fetchMock = stubYoutube([
      { languageCode: 'ja', baseUrl: 'https://yt.test/ja' },
      { languageCode: 'en', baseUrl: 'https://yt.test/en&fmt=srv3' },
    ]);
    expect(await fetchTranscript('https://youtu.be/abc')).toBe(
      "[♪♪♪]\nWe're no strangers to love",
    );
    expect(String(fetchMock.mock.calls[2][0])).toBe('https://yt.test/en');
  });

  it('자막이 없거나, 받다 실패하거나, 유튜브가 아니면 null', async () => {
    stubYoutube([]);
    expect(await fetchTranscript('https://youtu.be/abc')).toBeNull();

    stubYoutube([{ languageCode: 'ko', baseUrl: 'https://yt.test/ko' }], 429);
    expect(await fetchTranscript('https://youtu.be/abc')).toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network');
      }),
    );
    expect(await fetchTranscript('https://youtu.be/abc')).toBeNull();

    const fetchMock = stubYoutube([]);
    expect(await fetchTranscript('https://vimeo.com/123')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
