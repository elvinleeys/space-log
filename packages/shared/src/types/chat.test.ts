import { describe, expect, it } from 'vitest';
import { splitNdjson } from './chat';

describe('splitNdjson (챗봇 스트리밍 줄 나누기)', () => {
  it('완성된 줄은 이벤트로, 덜 온 마지막 줄은 rest로', () => {
    const { events, rest } = splitNdjson(
      '{"type":"delta","text":"안녕"}\n{"type":"delta","text":"하세',
    );
    expect(events).toEqual([{ type: 'delta', text: '안녕' }]);
    expect(rest).toBe('{"type":"delta","text":"하세');
    const next = splitNdjson(rest + '요"}\n');
    expect(next.events).toEqual([{ type: 'delta', text: '하세요' }]);
    expect(next.rest).toBe('');
  });

  it('빈 줄과 깨진 줄은 건너뛴다', () => {
    expect(
      splitNdjson('\n{bad}\n{"type":"done","message_id":null,"action":null}\n')
        .events,
    ).toEqual([{ type: 'done', message_id: null, action: null }]);
  });
});
