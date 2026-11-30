import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const { readSse, textOf } = await import('./stream');

const body = (chunks: string[]) =>
  new ReadableStream<Uint8Array>({
    start(c) {
      const e = new TextEncoder();
      chunks.forEach((x) => c.enqueue(e.encode(x)));
      c.close();
    },
  });

const all = async (it: AsyncGenerator<string>) => {
  const out: string[] = [];
  for await (const x of it) out.push(x);
  return out;
};

describe('readSse', () => {
  it('조각이 사건 중간에서 끊겨도 사건 단위로 data를 모은다', async () => {
    const out = await all(
      readSse(
        body([
          'event: a\ndata: {"x":',
          '1}\n\ndata: {"x":2}\r\n\r\n',
          'data: [DONE]\n\n',
        ]),
      ),
    );
    expect(out).toEqual(['{"x":1}', '{"x":2}']);
  });

  it('마지막 사건 뒤 빈 줄이 없어도 내놓는다', async () => {
    expect(await all(readSse(body(['data: {"y":1}'])))).toEqual(['{"y":1}']);
  });
});

describe('textOf (회사별 답 글 조각)', () => {
  it('openai Responses: output_text.delta만', () => {
    expect(
      textOf('openai', '{"type":"response.output_text.delta","delta":"안녕"}'),
    ).toBe('안녕');
    expect(textOf('openai', '{"type":"response.created"}')).toBe('');
    expect(() => textOf('openai', '{"type":"error"}')).toThrow();
  });

  it('claude Messages: content_block_delta의 text_delta만', () => {
    expect(
      textOf(
        'claude',
        '{"type":"content_block_delta","delta":{"type":"text_delta","text":"하세요"}}',
      ),
    ).toBe('하세요');
    expect(textOf('claude', '{"type":"message_start"}')).toBe('');
  });

  it('gemini: candidates[0].content.parts의 text를 잇는다', () => {
    expect(
      textOf(
        'gemini',
        '{"candidates":[{"content":{"parts":[{"text":"우주"},{"text":"먼지"}]}}]}',
      ),
    ).toBe('우주먼지');
  });
});
