/**
 * 긴 답 새 창 자리 (시안 L1954~1956 계산 그대로). chat은 챗봇 창 사각형.
 * - page: 760px 미만 전체 화면
 * - side: 챗봇 오른쪽에 자리가 넉넉하면 (요약은 챗봇 폭, 전체 보고서는 최대 640)
 * - center: 그 밖은 가운데 (요약은 챗봇 폭, 전체 보고서는 최대 720·화면 −48)
 * 세로: 요약 창은 챗봇 창과 같은 높이, 전체 보고서는 위 24 · 아래 84
 */
export function reportLayout(
  view: { width: number; height: number },
  chat: { top: number; bottom: number } | null,
  full: boolean,
):
  | { mode: 'page' }
  | {
      mode: 'side' | 'center';
      left: number;
      width: number;
      top: number;
      bottom: number;
    } {
  const W = view.width;
  if (W < 760) return { mode: 'page' };
  const cw = W < 1100 ? 400 : 440;
  const side = (W - cw) / 2 - 40;
  const top = full || !chat ? 24 : chat.top;
  const bottom = full || !chat ? 84 : view.height - chat.bottom;
  if (side >= (full ? 380 : cw)) {
    const width = full ? Math.min(640, side) : cw;
    return { mode: 'side', left: W / 2 + cw / 2 + 16, width, top, bottom };
  }
  const width = full ? Math.min(720, W - 48) : cw;
  return { mode: 'center', left: (W - width) / 2, width, top, bottom };
}
