import { describe, expect, it } from 'vitest';
import {
  canMoveAnalysisToMemo,
  canReanalyze,
  canStartAnalysis,
  keyPoints,
  memoWithKeyPoints,
  newMemoChars,
} from './analysis';

const detail = {
  one_line: '한 줄',
  key_points: ['첫째', '둘째', '셋째', '넷째'],
};
const before = {
  record_type: 'file' as const,
  status: 'done' as const,
  original_context: '메모',
  summary: null,
  summary_detail: null,
  analysis_status: 'none' as const,
  analyzed_context: null,
  analysis_moved_at: null,
};
const analyzed = {
  ...before,
  summary: '한 줄',
  summary_detail: detail,
  analysis_status: 'done' as const,
  analyzed_context: '메모',
};

describe('canStartAnalysis (AI 분석하기 버튼)', () => {
  it('분석 내용이 없는 메모·하이라이트·URL·영상·파일·캡처에 보이고 챗봇 답 기록에는 없다', () => {
    for (const record_type of [
      'memo',
      'highlight',
      'url',
      'video',
      'file',
      'capture',
    ] as const) {
      expect(canStartAnalysis({ ...before, record_type })).toBe(true);
    }
    for (const record_type of ['chat'] as const) {
      expect(canStartAnalysis({ ...before, record_type })).toBe(false);
    }
  });

  it('분석 중·분석 완료·삭제 중이면 숨긴다', () => {
    expect(canStartAnalysis({ ...before, analysis_status: 'analyzing' })).toBe(
      false,
    );
    expect(canStartAnalysis(analyzed)).toBe(false);
    expect(canStartAnalysis({ ...before, status: 'deleting' })).toBe(false);
  });

  it('분석이 실패했거나 지운 뒤에는 다시 보인다', () => {
    expect(canStartAnalysis({ ...before, analysis_status: 'failed' })).toBe(
      true,
    );
  });

  it('저장·색인이 끝나기 전에도 누를 수 있다', () => {
    expect(canStartAnalysis({ ...before, status: 'processing' })).toBe(true);
  });
});

describe('canReanalyze · newMemoChars (다시 분석: 새로 쓴 글자 10자 이상)', () => {
  it('메모가 분석 때와 같으면 0자, 비활성', () => {
    expect(newMemoChars(analyzed)).toBe(0);
    expect(canReanalyze(analyzed)).toBe(false);
  });

  it('공백을 빼고 10자부터 활성', () => {
    const nine = { ...analyzed, original_context: '메모 가나다라마 바사아자' }; // 새 글자 9자
    expect(newMemoChars(nine)).toBe(9);
    expect(canReanalyze(nine)).toBe(false);
    const ten = { ...analyzed, original_context: '메모 가나다라마 바사아자차' };
    expect(newMemoChars(ten)).toBe(10);
    expect(canReanalyze(ten)).toBe(true);
  });

  it('앞·가운데에 새로 쓴 글자도 센다', () => {
    expect(newMemoChars({ ...analyzed, original_context: '가나다 메모' })).toBe(
      3,
    );
  });

  it("'메모에 옮기기'로 덧붙인 요약 줄은 세지 않는다", () => {
    const moved = {
      ...analyzed,
      original_context: memoWithKeyPoints(analyzed),
      analysis_moved_at: '2026-11-30T00:00:00Z',
    };
    expect(newMemoChars(moved)).toBe(0);
    expect(canReanalyze(moved)).toBe(false);
    // 옮긴 뒤 끝에 10자를 더 쓰면 그 10자만 센다
    const more = {
      ...moved,
      original_context: `${moved.original_context}\n가나다라마바사아자차`,
    };
    expect(newMemoChars(more)).toBe(10);
  });

  it('분석 내용이 없거나 분석 중이면 비활성', () => {
    expect(
      canReanalyze({
        ...before,
        original_context: '다른 메모 열 글자 넘게 씀',
      }),
    ).toBe(false);
    expect(
      canReanalyze({
        ...analyzed,
        analysis_status: 'analyzing',
        original_context: '메모 가나다라마바사아자차카',
      }),
    ).toBe(false);
  });
});

describe('canMoveAnalysisToMemo (메모에 옮기기)', () => {
  it('분석 내용이 있고 아직 옮기지 않았을 때만', () => {
    expect(canMoveAnalysisToMemo(analyzed)).toBe(true);
    expect(
      canMoveAnalysisToMemo({
        ...analyzed,
        analysis_moved_at: '2026-11-28T00:00:00Z',
      }),
    ).toBe(false);
    expect(canMoveAnalysisToMemo(before)).toBe(false);
  });
});

describe('keyPoints · memoWithKeyPoints', () => {
  it('핵심 내용은 최대 3개, 빈 값 제외', () => {
    expect(keyPoints(analyzed)).toEqual(['첫째', '둘째', '셋째']);
    expect(
      keyPoints({ summary_detail: { key_points: [' a ', '', 3] } }),
    ).toEqual(['a']);
    expect(keyPoints({ summary_detail: null })).toEqual([]);
  });

  it('지금 메모 끝에 빈 줄을 두고 핵심 3개만 덧붙인다 (한 줄 요약은 옮기지 않음)', () => {
    expect(memoWithKeyPoints(analyzed)).toBe('메모\n\n· 첫째\n· 둘째\n· 셋째');
  });

  it('메모가 비어 있으면 핵심 내용만', () => {
    expect(memoWithKeyPoints({ ...analyzed, original_context: '  ' })).toBe(
      '· 첫째\n· 둘째\n· 셋째',
    );
  });
});
