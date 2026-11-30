import 'server-only';
import { after } from 'next/server';

/** 가공 서버 응답을 기다리는 시간. Render 무료 플랜은 잠들었다 깨는 데 30초~1분 걸린다 (apps/worker/CLAUDE.md '배포') */
export const WORKER_TIMEOUT_MS = 60_000;

/**
 * 가공 서버(apps/worker)에 가공(글자 추출 + 원문 조각 벡터)을 요청한다. 클라이언트 응답은 기다리게 하지 않는다.
 * AI 분석(AI 정리글)은 포함하지 않는다. 분석은 'AI 분석하기' 버튼의 분석 API에서 따로 요청한다.
 * 요청이 실패하면 기록은 queued로 남고, 가공 서버가 다음에 켜질 때 오래 멈춘 기록을 다시 처리한다 (apps/worker/main.py).
 * transcript는 수집앱이 받아 보낸 영상 자막이다. 저장하지 않으므로 이 요청을 놓치면 사라지고, 그때는 링크만 저장된다.
 */
export function requestProcessing(recordId: string, transcript?: string): void {
  post('/process', recordId, '가공', transcript);
}

/**
 * 가공 서버에 AI 분석(핵심 1줄 + 요약 3개)을 요청한다. 클라이언트 응답은 기다리게 하지 않는다.
 * 부르기 전에 analysis_status를 analyzing으로 바꿔 둔다. 가공 서버가 끝나면 done 또는 failed로 바꾼다.
 * 분석해도 되는지(다시 분석 조건, AI 활용 꺼짐 그룹)는 부르는 쪽이 먼저 판단한다.
 */
export function requestAnalysis(recordId: string): void {
  post('/analyze', recordId, '분석');
}

/**
 * 기록 상세 'AI 추천': 가공 서버가 기존 그룹 중 하나를 골라 바로 돌려준다 (suggested_group_id에도 남김).
 * 응답을 기다린다. 가공 서버가 없거나 실패·시간 초과면 null (화면은 '찾지 못했어요')
 */
export async function recommendGroup(recordId: string): Promise<string | null> {
  const base = process.env.WORKER_URL;
  const secret = process.env.WORKER_SECRET;
  if (!base || !secret) return null;
  try {
    const res = await fetch(new URL('/recommend', base), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Worker-Secret': secret,
      },
      body: JSON.stringify({ record_id: recordId }),
      signal: AbortSignal.timeout(WORKER_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.warn(
        `[worker] 추천 요청 거절 ${res.status} (record ${recordId})`,
      );
      return null;
    }
    const body = (await res.json()) as { group_id?: unknown };
    return typeof body.group_id === 'string' ? body.group_id : null;
  } catch (e) {
    console.warn(`[worker] 추천 요청 실패 (record ${recordId}):`, e);
    return null;
  }
}

/**
 * 응답을 돌려준 뒤(after) 가공 서버를 부르고 끝까지 기다린다.
 * Vercel 같은 서버리스는 응답 뒤 함수를 멈추므로, 기다리지 않는 fetch는 나가기 전에 끊긴다. after는 끝날 때까지 살려 둔다.
 * 라우트 핸들러·서버 액션 안에서만 부른다 (after는 요청 범위에서만 쓸 수 있다)
 */
function post(
  path: string,
  recordId: string,
  label: string,
  transcript?: string,
): void {
  const base = process.env.WORKER_URL;
  const secret = process.env.WORKER_SECRET;
  if (!base || !secret) return;

  after(async () => {
    try {
      const res = await fetch(new URL(path, base), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Worker-Secret': secret,
        },
        body: JSON.stringify({ record_id: recordId, transcript }),
        signal: AbortSignal.timeout(WORKER_TIMEOUT_MS),
      });
      // 401(WORKER_SECRET 불일치)·422 등도 원인을 알 수 있게 남긴다. 비밀값은 남기지 않는다
      if (!res.ok)
        console.warn(
          `[worker] ${label} 요청 거절 ${res.status} (record ${recordId})`,
        );
    } catch (e) {
      console.warn(
        `[worker] ${label} 요청 실패, queued로 남김 (record ${recordId}):`,
        e,
      );
    }
  });
}
