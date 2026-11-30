import { describe, expect, it } from 'vitest';
import { reportLayout } from './reportLayout';

const chat = { top: 256, bottom: 816 };

describe('reportLayout (긴 답 새 창 자리)', () => {
  it('760px 미만은 전체 화면', () => {
    expect(reportLayout({ width: 390, height: 844 }, chat, false)).toEqual({
      mode: 'page',
    });
  });

  it('넓으면 챗봇 오른쪽: 요약은 챗봇 높이·폭, 전체 보고서는 최대 640', () => {
    const view = { width: 1440, height: 900 };
    expect(reportLayout(view, chat, false)).toEqual({
      mode: 'side',
      left: 720 + 220 + 16,
      width: 440,
      top: 256,
      bottom: 84,
    });
    expect(reportLayout(view, chat, true)).toMatchObject({
      mode: 'side',
      width: 460,
      top: 24,
      bottom: 84,
    });
  });

  it('자리가 모자라면 가운데, 전체 보고서는 최대 720', () => {
    expect(reportLayout({ width: 1000, height: 800 }, chat, true)).toEqual({
      mode: 'center',
      left: 140,
      width: 720,
      top: 24,
      bottom: 84,
    });
    expect(
      reportLayout({ width: 700 + 100, height: 800 }, chat, true),
    ).toMatchObject({ mode: 'center', width: 720, left: 40 });
  });
});
