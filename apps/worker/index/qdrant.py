"""Qdrant 벡터 색인. 컬렉션 하나(config.QDRANT_COLLECTION)에 요약본·원문 조각을 함께 둔다.

- payload: user_id, record_id, group_id, vector_kind(summary|chunk), chunk일 때 chunk_index·file_id. 글은 넣지 않는다
- 점 id는 기록 id와 다르게 uuid5(record_id:kind:file_id:chunk_index)로 만든다 (같은 조각을 다시 넣으면 같은 id)
- 다시 넣을 때는 그 기록·그 종류의 벡터를 먼저 지운다 (조각 수가 바뀔 수 있다)
"""

import logging
import uuid
from collections.abc import Callable

from qdrant_client import QdrantClient, models

import config
from stores.base import Record

from .base import Chunk

logger = logging.getLogger(__name__)

# 검색·삭제·갱신 조건으로 쓰는 payload (keyword 색인)
INDEXED_FIELDS = ("user_id", "record_id", "group_id", "vector_kind")

Embed = Callable[[list[str]], list[list[float]]]


def point_id(record_id: str, kind: str, file_id: str | None = None, index: int = 0) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"{record_id}:{kind}:{file_id or ''}:{index}"))


class QdrantIndex:
    def __init__(
        self,
        client: QdrantClient,
        embed: Embed,
        collection: str = config.QDRANT_COLLECTION,
        dim: int = config.EMBEDDING_DIM,
        embedding_model: str | None = None,
    ) -> None:
        self.client = client
        self.embed = embed
        self.collection = collection
        self.dim = dim
        # 저장한 벡터를 만든 모델. 가공이 끝나면 information_record.embedding_model에 남긴다
        self.embedding_model = embedding_model or config.embedding_model()
        self._ready = False

    def ensure_collection(self) -> None:
        """컬렉션이 없으면 만든다 (처음 한 번). Qdrant 대시보드에서 따로 만들 필요가 없다."""
        if self._ready:
            return
        if not self.client.collection_exists(self.collection):
            self.client.create_collection(
                self.collection,
                vectors_config=models.VectorParams(size=self.dim, distance=models.Distance.COSINE),
            )
            for field in INDEXED_FIELDS:
                self.client.create_payload_index(
                    self.collection, field, field_schema=models.PayloadSchemaType.KEYWORD
                )
            logger.info("Qdrant 컬렉션 %s 만듦 (%d차원)", self.collection, self.dim)
        self._ready = True

    def replace_chunks(self, record: Record, chunks: list[Chunk]) -> None:
        texts = [c for c in chunks if c.text.strip()]
        self._replace(
            record,
            "chunk",
            [(c.text, {"chunk_index": c.chunk_index, "file_id": c.file_id}, c.file_id, c.chunk_index) for c in texts],
        )

    def delete_record(self, record_id: str) -> None:
        self.ensure_collection()
        self.client.delete(
            self.collection,
            points_selector=models.FilterSelector(
                filter=models.Filter(
                    must=[models.FieldCondition(key="record_id", match=models.MatchValue(value=record_id))]
                )
            ),
            wait=True,
        )

    def replace_summary(self, record: Record, text: str) -> None:
        self._replace(record, "summary", [(text, {}, None, 0)] if text.strip() else [])

    def _replace(
        self,
        record: Record,
        kind: str,
        items: list[tuple[str, dict, str | None, int]],
    ) -> None:
        self.ensure_collection()
        # 임베딩을 먼저 만든다. 실패하면 기존 벡터를 지우지 않고 그대로 둔다
        vectors = self.embed([text for text, *_ in items]) if items else []
        self.client.delete(
            self.collection,
            points_selector=models.FilterSelector(
                filter=models.Filter(
                    must=[
                        models.FieldCondition(key="record_id", match=models.MatchValue(value=record.record_id)),
                        models.FieldCondition(key="vector_kind", match=models.MatchValue(value=kind)),
                    ]
                )
            ),
            wait=True,
        )
        if not items:
            return
        self.client.upsert(
            self.collection,
            points=[
                models.PointStruct(
                    id=point_id(record.record_id, kind, file_id, index),
                    vector=vector,
                    payload={
                        "user_id": record.owner_id,
                        "record_id": record.record_id,
                        "group_id": record.group_id,
                        "vector_kind": kind,
                        **extra,
                    },
                )
                for (_, extra, file_id, index), vector in zip(items, vectors, strict=True)
            ],
            wait=True,
        )
        logger.info("record %s: %s 벡터 %d개 저장", record.record_id, kind, len(items))
