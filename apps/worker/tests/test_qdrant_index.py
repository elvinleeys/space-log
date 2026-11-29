from qdrant_client import QdrantClient, models

from index.base import Chunk
from index.qdrant import QdrantIndex, point_id
from stores.base import Record

DIM = 4


def fake_embed(texts: list[str]) -> list[list[float]]:
    # 글 길이로 만든 가짜 벡터 (Qdrant는 0벡터를 cosine으로 받지 않아 1을 더한다)
    return [[float(len(t)) + 1, 1.0, 0.0, 0.0] for t in texts]


def make_index() -> QdrantIndex:
    return QdrantIndex(QdrantClient(":memory:"), fake_embed, collection="records", dim=DIM)


def record(group: str = "g1") -> Record:
    return Record(record_id="r1", owner_id="u1", group_id=group, record_type="memo", status="processing")


def points(index: QdrantIndex, kind: str | None = None):
    must = [models.FieldCondition(key="record_id", match=models.MatchValue(value="r1"))]
    if kind:
        must.append(models.FieldCondition(key="vector_kind", match=models.MatchValue(value=kind)))
    result, _ = index.client.scroll("records", scroll_filter=models.Filter(must=must), limit=100)
    return result


def test_원문_조각을_payload와_함께_저장하고_글은_넣지_않는다():
    index = make_index()
    index.replace_chunks(record(), [Chunk(None, 0, "첫 조각"), Chunk(None, 1, "둘째 조각")])
    saved = sorted(points(index, "chunk"), key=lambda p: p.payload["chunk_index"])
    assert [p.payload for p in saved] == [
        {"user_id": "u1", "record_id": "r1", "group_id": "g1", "vector_kind": "chunk", "chunk_index": 0, "file_id": None},
        {"user_id": "u1", "record_id": "r1", "group_id": "g1", "vector_kind": "chunk", "chunk_index": 1, "file_id": None},
    ]
    assert all("text" not in p.payload for p in saved)
    # 점 id는 기록 id와 다르다
    assert all(str(p.id) != "r1" for p in saved)


def test_다시_넣으면_기존_조각을_지우고_새로_저장한다():
    index = make_index()
    index.replace_chunks(record(), [Chunk(None, i, f"조각 {i}") for i in range(3)])
    index.replace_chunks(record(group="g2"), [Chunk(None, 0, "하나만")])
    saved = points(index, "chunk")
    assert len(saved) == 1
    # 저장 직전 기록(현재 group_id)을 쓴다
    assert saved[0].payload["group_id"] == "g2"


def test_요약본은_하나만_두고_원문_조각은_건드리지_않는다():
    index = make_index()
    index.replace_chunks(record(), [Chunk(None, 0, "조각")])
    index.replace_summary(record(), "핵심 1줄\n요약")
    index.replace_summary(record(), "다시 분석한 요약")
    assert len(points(index, "summary")) == 1
    assert len(points(index, "chunk")) == 1


def test_빈_글은_임베딩하지_않고_기존_벡터만_지운다():
    calls: list[list[str]] = []

    def embed(texts: list[str]) -> list[list[float]]:
        calls.append(texts)
        return fake_embed(texts)

    index = QdrantIndex(QdrantClient(":memory:"), embed, collection="records", dim=DIM)
    index.replace_chunks(record(), [Chunk(None, 0, "조각")])
    index.replace_chunks(record(), [Chunk(None, 0, "   ")])
    assert points(index) == []
    assert calls == [["조각"]]


def test_임베딩이_실패하면_기존_벡터를_지우지_않는다():
    index = make_index()
    index.replace_chunks(record(), [Chunk(None, 0, "조각")])

    def broken(texts: list[str]) -> list[list[float]]:
        raise RuntimeError("embedding down")

    index.embed = broken
    try:
        index.replace_chunks(record(), [Chunk(None, 0, "새 조각")])
    except RuntimeError:
        pass
    assert len(points(index, "chunk")) == 1


def test_컬렉션이_없으면_만들고_payload_색인을_건다():
    index = make_index()
    index.ensure_collection()
    assert index.client.collection_exists("records")
    info = index.client.get_collection("records")
    assert info.config.params.vectors.size == DIM


def test_점_id는_같은_조각이면_같다():
    assert point_id("r1", "chunk", "f1", 2) == point_id("r1", "chunk", "f1", 2)
    assert point_id("r1", "chunk", "f1", 2) != point_id("r1", "chunk", "f2", 2)
