import { describe, expect, it } from 'vitest';
import { chatAnswerToSummary, chatRecordTitle, splitNdjson } from './chat';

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

describe('chatAnswerToSummary (기록으로 저장 양식)', () => {
  it('첫 줄들은 핵심 1줄, ·로 시작하는 줄은 요약 3개까지', () => {
    expect(
      chatAnswerToSummary(
        '‘온보딩’ 기록이에요.\n첫 화면 이야기예요.\n· 버튼 키우기\n·목록 먼저\n• 이탈 줄이기\n· 넷째',
      ),
    ).toEqual({
      one_line: '‘온보딩’ 기록이에요. 첫 화면 이야기예요.',
      key_points: ['버튼 키우기', '목록 먼저', '이탈 줄이기'],
    });
  });

  it('요약 줄이 없는 답(FAQ)은 빈 배열', () => {
    expect(chatAnswerToSummary('그룹을 연 뒤 삭제를 고르면 돼요.\r\n')).toEqual(
      {
        one_line: '그룹을 연 뒤 삭제를 고르면 돼요.',
        key_points: [],
      },
    );
  });

  it('제목은 질문 앞 20자', () => {
    expect(
      chatRecordTitle('  온보딩 첫 화면 개선 아이디어가 뭐였는지 알려줘  '),
    ).toBe('우주먼지 답변 · 온보딩 첫 화면 개선 아이디어가 뭐였');
  });
});
