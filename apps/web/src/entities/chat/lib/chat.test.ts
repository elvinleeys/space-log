import { describe, expect, it } from 'vitest';
import { chipsFor, faqAnswerOf, faqEntryOf, FAQ_QUESTIONS } from '../model/faq';
import { conversationTitle, detectIntent } from './intent';
import { buildUserPrompt, summaryOf } from './prompt';

describe('detectIntent', () => {
  it('기간·그룹이 들어간 정리 요청은 묶음 분석 보고서', () => {
    expect(detectIntent('이번 주 기록 정리해줘')).toEqual({
      kind: 'report',
      period: 'week',
      group: null,
    });
    expect(detectIntent('오늘 넣은 거 요약해줘')).toMatchObject({
      period: 'today',
    });
    expect(detectIntent('이번 주 기록 알려주세요')).toMatchObject({
      kind: 'report',
    });
    expect(
      detectIntent('제품 기획 그룹 정리해줘', ['기획', '제품 기획']),
    ).toEqual({ kind: 'report', period: null, group: '제품 기획' });
  });

  it('분류 안 된 기록 정리 → AI 추천 (그룹 보고서보다 먼저)', () => {
    expect(
      detectIntent('분류 안 된 기록 정리해줘', ['분류 안 된 기록']).kind,
    ).toBe('recommend');
    expect(detectIntent('분류 안 된 기록은 어디에 넣을까').kind).toBe(
      'recommend',
    );
  });

  it('기록 하나 분석: 따옴표 제목, 이 기록', () => {
    expect(detectIntent('‘온보딩 첫 화면 개선’ 분석해줘')).toEqual({
      kind: 'analyze',
      title: '온보딩 첫 화면 개선',
      refers: false,
    });
    expect(detectIntent('이 기록 분석해줘')).toEqual({
      kind: 'analyze',
      title: null,
      refers: true,
    });
    expect(detectIntent('온보딩 메모 분석해줘').kind).toBe('analyze');
    expect(detectIntent('AI 분석이 뭐예요').kind).toBe('faq');
  });

  it('사용법 질문은 FAQ 답 (AI 없이)', () => {
    const i = detectIntent('그룹을 어떻게 지우나요');
    expect(i.kind).toBe('faq');
    expect(i.kind === 'faq' && i.answer).toContain('그룹 삭제');
    expect(detectIntent('AI 분석이 뭐예요').kind).toBe('faq');
  });

  it('찾는 질문·그 밖은 기록 검색', () => {
    expect(detectIntent('지난번 온보딩 메모 어디 있었지?')).toEqual({
      kind: 'search',
      wantFind: true,
    });
    expect(detectIntent('김치찌개 끓이는 법')).toEqual({
      kind: 'search',
      wantFind: false,
    });
    // '분석' 없이 앞 대화를 가리키는 질문은 이어 묻기 검색
    expect(detectIntent('이전 대화 내용 중 이것을 정리해 볼래').kind).toBe(
      'search',
    );
  });
});

describe('faq · chips · 제목', () => {
  it('FAQ 탭 답은 시안 문구', () => {
    expect(faqAnswerOf('기록은 어떻게 넣어요')).toContain('기록 넣기');
  });
  it('FAQ 바로가기는 시안 act 그대로', () => {
    const acts = Object.fromEntries(
      FAQ_QUESTIONS.map(({ q }) => [q, faqEntryOf(q).act]),
    );
    expect(acts).toMatchObject({
      '기록은 어떻게 넣어요': 'add',
      '이번 주 기록 알려주세요': 'week',
      'AI 분석이 뭐예요': null,
      '그룹을 지우고 싶어요': null,
      'Space로 볼 수 있나요': 'space',
      '기록이 안 보여요': 'all',
      '기록을 검색할 수 있나요': 'search',
    });
    const off = detectIntent('기록이 안 보여요');
    expect(off.kind === 'faq' && off.act).toBe('all');
    const i = detectIntent('기록은 어떻게 넣나요');
    expect(i.kind === 'faq' && i.act).toBe('add');
  });
  it('추천 칩: 처음 5개, 물은 뒤 4개, 물은 것 빼기', () => {
    expect(chipsFor([])).toHaveLength(5);
    const after = chipsFor(['이번 주 기록 정리해줘']);
    expect(after).toHaveLength(4);
    expect(after).not.toContain('이번 주 기록 정리해줘');
    // '정리해줘'와 겹치는 '알려주세요'는 칩에 두지 않는다 (FAQ 탭에는 남음)
    expect(chipsFor([])).not.toContain('이번 주 기록 알려주세요');
  });
  it('대화 제목은 첫 질문 앞 40자', () => {
    expect(conversationTitle('  짧은   질문 ')).toBe('짧은 질문');
    expect(conversationTitle('가'.repeat(50))).toHaveLength(41);
  });
});

describe('prompt', () => {
  const m = {
    title: '온보딩 메모',
    kind: '텍스트 · 텍스트 · 10자',
    group: '제품 기획',
    added: '11월 30일',
    summary: '',
    body: '첫 화면 개선',
    memo: '',
  };
  it('재료·질문·이전 대화를 담는다', () => {
    const p = buildUserPrompt({
      question: '온보딩 뭐였지',
      materials: [m],
      history: [{ role: 'user', content: '안녕' }],
    });
    expect(p).toContain('이전 대화:\n사용자: 안녕');
    expect(p).toContain('[1] ‘온보딩 메모’');
    expect(p).toContain('본문: 첫 화면 개선');
    expect(p).toContain('질문: 온보딩 뭐였지');
  });
  it('기간 정리는 기간 이름을 넣는다', () => {
    expect(
      buildUserPrompt({
        question: 'q',
        materials: [m],
        history: [],
        periodLabel: '이번 주',
      }),
    ).toContain('이번 주에 넣은 기록 1개를 그룹별');
  });
  it('AI 분석 칸을 한 줄로', () => {
    expect(summaryOf({ one_line: '핵심', key_points: ['a', 'b'] })).toBe(
      '핵심 / a / b',
    );
    expect(summaryOf(null)).toBe('');
  });
});
