import 'server-only';

// 챗봇 답을 만드는 AI 호출 (물어보기, 2026-11-30 결정: 가공 서버와 같은 AI_PROVIDER·AI_API_KEY).
// SDK를 새로 넣지 않고 회사마다 스트리밍 API를 fetch로 부른다. 키는 서버 환경변수에만 둔다

export type AiProvider = 'openai' | 'claude' | 'gemini';

/**
 * 챗봇 기본 모델. CHAT_MODEL로 바꿀 수 있다. openai는 질문마다 부르고 첫 글자가 빨라야 해서
 * 가공 서버(AI 분석, gpt-6.2-astra)보다 가벼운 sol을 쓴다 (2026-11-30 결정). 나머지는 가공 서버와 같은 값
 */
export const AI_DEFAULT_MODELS: Record<AiProvider, string> = {
  openai: 'gpt-6.2-sol',
  claude: 'claude-opus-5-5',
  gemini: 'gemini-3.8-flash',
};

/** 답 길이 상한 (핵심 1줄 + 요약 3개, 정리 답은 조금 더) */
const MAX_OUTPUT_TOKENS = 1200;
/** AI가 첫 글자를 보내기까지 기다리는 시간 */
const AI_TIMEOUT_MS = 60_000;

export function aiConfig(): {
  provider: AiProvider;
  apiKey: string;
  model: string;
} | null {
  const p = (process.env.AI_PROVIDER || 'openai') as AiProvider;
  const provider = p in AI_DEFAULT_MODELS ? p : 'openai';
  const apiKey = process.env.AI_API_KEY ?? '';
  if (!apiKey) return null;
  return {
    provider,
    apiKey,
    model: process.env.CHAT_MODEL || AI_DEFAULT_MODELS[provider],
  };
}

/**
 * SSE(server-sent events) 본문을 사건 단위의 data 글로 나눈다.
 * 사건은 빈 줄로 끝나고, data: 줄이 여러 개면 줄바꿈으로 잇는다. '[DONE]'은 끝 표시라 내놓지 않는다
 */
export async function* readSse(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  const flush = function* (chunk: string) {
    const data = chunk
      .split(/\r?\n/)
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).replace(/^ /, ''))
      .join('\n');
    if (data && data !== '[DONE]') yield data;
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let at: number;
    while ((at = buf.search(/\r?\n\r?\n/)) >= 0) {
      const chunk = buf.slice(0, at);
      buf = buf.slice(at).replace(/^\r?\n\r?\n/, '');
      yield* flush(chunk);
    }
  }
  if (buf.trim()) yield* flush(buf);
}

/** 회사별 SSE data 한 덩어리에서 답 글 조각만 꺼낸다 (없으면 ''). 오류 사건이면 throw */
export function textOf(provider: AiProvider, data: string): string {
  const j = JSON.parse(data) as Record<string, unknown>;
  if (provider === 'openai') {
    if (j.type === 'response.output_text.delta' && typeof j.delta === 'string')
      return j.delta;
    if (j.type === 'error' || j.type === 'response.failed')
      throw new Error('openai 스트림 오류');
    return '';
  }
  if (provider === 'claude') {
    const d = j.delta as { type?: string; text?: string } | undefined;
    if (j.type === 'content_block_delta' && d?.type === 'text_delta')
      return d.text ?? '';
    if (j.type === 'error') throw new Error('claude 스트림 오류');
    return '';
  }
  // gemini: candidates[0].content.parts[].text
  const parts = (
    j.candidates as { content?: { parts?: { text?: string }[] } }[] | undefined
  )?.[0]?.content?.parts;
  return (parts ?? []).map((x) => x.text ?? '').join('');
}

function request(
  cfg: { provider: AiProvider; apiKey: string; model: string },
  system: string,
  user: string,
): { url: string; init: RequestInit } {
  const json = { 'Content-Type': 'application/json' };
  if (cfg.provider === 'openai')
    return {
      url: 'https://api.openai.com/v1/responses',
      init: {
        method: 'POST',
        headers: { ...json, Authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify({
          model: cfg.model,
          instructions: system,
          input: user,
          max_output_tokens: MAX_OUTPUT_TOKENS,
          stream: true,
        }),
      },
    };
  if (cfg.provider === 'claude')
    return {
      url: 'https://api.anthropic.com/v1/messages',
      init: {
        method: 'POST',
        headers: {
          ...json,
          'x-api-key': cfg.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: cfg.model,
          system,
          max_tokens: MAX_OUTPUT_TOKENS,
          messages: [{ role: 'user', content: user }],
          stream: true,
        }),
      },
    };
  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:streamGenerateContent?alt=sse`,
    init: {
      method: 'POST',
      headers: { ...json, 'x-goog-api-key': cfg.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
      }),
    },
  };
}

/** 답 글을 조각마다 내놓는다. 키가 없거나 요청이 거절되면 throw (부르는 쪽이 오류 줄을 보낸다) */
export async function* streamAnswer(
  system: string,
  user: string,
  signal?: AbortSignal,
): AsyncGenerator<string> {
  const cfg = aiConfig();
  if (!cfg) throw new Error('AI_API_KEY가 없음');
  const { url, init } = request(cfg, system, user);
  const res = await fetch(url, {
    ...init,
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(AI_TIMEOUT_MS)])
      : AbortSignal.timeout(AI_TIMEOUT_MS),
  });
  if (!res.ok || !res.body) {
    // 응답 본문은 기록 내용이 섞일 수 있어 남기지 않는다
    throw new Error(`${cfg.provider} 요청 거절 ${res.status}`);
  }
  for await (const data of readSse(res.body)) {
    const text = textOf(cfg.provider, data);
    if (text) yield text;
  }
}
