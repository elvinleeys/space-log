import 'server-only';

// 챗봇 질문을 벡터로 바꾼다. 가공 서버(apps/worker/ai/embed.py)와 같은 OpenAI 모델이어야 검색이 된다
const DEFAULT_EMBEDDING_MODEL = 'text-embedding-3-small';

/** EMBEDDING_API_KEY, 비면 AI_PROVIDER가 openai일 때 AI_API_KEY (가공 서버 config.embedding_api_key와 같은 규칙) */
function embeddingKey(): string {
  const own = process.env.EMBEDDING_API_KEY;
  if (own) return own;
  return (process.env.AI_PROVIDER || 'openai') === 'openai'
    ? (process.env.AI_API_KEY ?? '')
    : '';
}

/** 글 하나의 벡터. 키가 없거나 실패하면 throw */
export async function embedText(text: string): Promise<number[]> {
  const key = embeddingKey();
  if (!key) throw new Error('임베딩 키가 없음 (EMBEDDING_API_KEY)');
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: process.env.EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL,
      input: text,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`임베딩 요청 거절 ${res.status}`);
  const body = (await res.json()) as { data?: { embedding?: number[] }[] };
  const v = body.data?.[0]?.embedding;
  if (!Array.isArray(v)) throw new Error('임베딩 응답에 벡터가 없음');
  return v;
}
