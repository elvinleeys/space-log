"""글을 벡터로 바꾼다 (원문 조각·요약본 벡터).

- 임베딩은 AI_PROVIDER와 상관없이 OpenAI(config.embedding_model)로 한다. 챗봇 질문도 같은 모델로 바꿔야 검색이 된다
- 키(config.embedding_api_key)가 있으면 기록에서 뽑은 글자가 OpenAI로 전송된다
"""

import config

from .clients import openai_client as _openai_client


class EmbeddingError(Exception):
    pass


def embed_texts(texts: list[str]) -> list[list[float]]:
    """texts와 같은 순서의 벡터. 빈 글은 부르는 쪽이 미리 뺀다 (빈 글을 넣으면 ValueError)."""
    if any(not t.strip() for t in texts):
        raise ValueError("빈 글은 임베딩하지 않는다")
    if not texts:
        return []
    api_key = config.embedding_api_key()
    if not api_key:
        raise EmbeddingError("임베딩 키가 없음 (EMBEDDING_API_KEY 또는 AI_PROVIDER=openai의 AI_API_KEY)")

    client = _openai_client(api_key)
    vectors: list[list[float]] = []
    for start in range(0, len(texts), config.EMBEDDING_BATCH):
        batch = texts[start : start + config.EMBEDDING_BATCH]
        response = client.embeddings.create(model=config.embedding_model(), input=batch)
        # 응답은 index 순서가 보장되지 않을 수 있어 index로 맞춘다
        vectors += [d.embedding for d in sorted(response.data, key=lambda d: d.index)]
    return vectors
