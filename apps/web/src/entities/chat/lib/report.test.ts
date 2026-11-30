import { describe, expect, it } from 'vitest';
import {
  buildReport,
  frequentWords,
  reportText,
  splitReportAnswer,
} from './report';

const rec = (title: string, group: string, memo = '', body = '') => ({
  title,
  group,
  memo,
  body,
});

describe('묶음 분석 보고서 계산', () => {
  it('한눈에 보기·그룹별 목록 (많은 그룹부터, 제목 — 메모 앞부분)', () => {
    const r = buildReport(
      [
        rec('온보딩 메모', '제품 기획', '첫 화면 이탈이 많다'),
        rec('검색 회의', '제품 기획'),
        rec('색 대비', '디자인', 'a'.repeat(60)),
      ],
      { title: '이번 주 기록 정리', label: '이번 주' },
    );
    expect(r.intro).toBe(
      '이번 주에 넣은 기록을 그룹별로 정리했어요. 기록 제목 옆은 남겨 둔 메모의 앞부분이에요.',
    );
    expect(r.overview).toEqual([
      '이번 주에 넣은 기록 3개, 그룹 2곳',
      '가장 많이 넣은 그룹은 ‘제품 기획’(2개)이에요',
      '메모를 남긴 기록 2개, 메모가 없는 기록 1개',
    ]);
    expect(r.groups[0]).toEqual({
      name: '제품 기획',
      count: 2,
      items: ['온보딩 메모 — 첫 화면 이탈이 많다', '검색 회의'],
    });
    expect(r.groups[1].items[0]).toBe(`색 대비 — ${'a'.repeat(48)}…`);
  });

  it('자주 나온 낱말: 조사를 떼고 2번 이상, 숫자·흔한 말은 빼기', () => {
    expect(
      frequentWords([
        '온보딩 화면을 고친다',
        '온보딩은 화면이 중요해요 2026 기록',
        '온보딩 흐름',
      ]),
    ).toEqual([
      { word: '온보딩', count: 3 },
      { word: '화면', count: 2 },
    ]);
  });

  it('AI 답 나누기: 핵심·요약·다음에 해 볼 것', () => {
    expect(
      splitReportAnswer(
        '이번 주는 기획 중심이에요.\n· 하나\n· 둘\n· 셋\n· 넷\n다음에 해 볼 것:\n· 메모 남기기\n· AI 분석 해 보기',
      ),
    ).toEqual({
      key: '이번 주는 기획 중심이에요.',
      points: ['하나', '둘', '셋'],
      next: ['메모 남기기', 'AI 분석 해 보기'],
    });
    expect(splitReportAnswer('핵심만').next).toEqual([]);
  });

  it('복사 글', () => {
    const r = {
      ...buildReport([rec('온보딩', '기획')], {
        title: '이번 주 기록 정리',
        label: '이번 주',
      }),
      next: ['메모 남기기'],
    };
    expect(reportText(r)).toContain('기획 · 1개\n· 온보딩');
    expect(reportText(r)).toContain('다음에 해 볼 것\n· 메모 남기기');
    expect(reportText(r)).not.toContain('자주 나온 낱말');
  });
});
