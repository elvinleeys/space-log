from types import SimpleNamespace

import pytest

import ai.embed as embed_module
import config
from ai.embed import EmbeddingError, embed_texts


class FakeEmbeddings:
    def __init__(self) -> None:
        self.calls: list[list[str]] = []

    def create(self, model: str, input: list[str]):
        self.calls.append(input)
        # 순서를 뒤집어 돌려줘도 index로 맞추는지 본다
        data = [SimpleNamespace(index=i, embedding=[float(len(t))]) for i, t in enumerate(input)]
        return SimpleNamespace(data=list(reversed(data)))


@pytest.fixture
def fake(monkeypatch):
    embeddings = FakeEmbeddings()
    monkeypatch.setattr(embed_module, "_openai_client", lambda key: SimpleNamespace(embeddings=embeddings))
    monkeypatch.setenv("EMBEDDING_API_KEY", "test-key")
    return embeddings


def test_순서를_지키고_묶음으로_나눠_보낸다(fake, monkeypatch):
    monkeypatch.setattr(config, "EMBEDDING_BATCH", 2)
    assert embed_texts(["a", "bb", "ccc"]) == [[1.0], [2.0], [3.0]]
    assert fake.calls == [["a", "bb"], ["ccc"]]


def test_빈_글은_받지_않는다(fake):
    with pytest.raises(ValueError):
        embed_texts(["a", "  "])
    assert embed_texts([]) == []
    assert fake.calls == []


def test_키가_없으면_보내지_않는다(monkeypatch):
    for name in ("EMBEDDING_API_KEY", "AI_API_KEY"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("AI_PROVIDER", "claude")
    with pytest.raises(EmbeddingError):
        embed_texts(["a"])


def test_AI가_openai면_AI_API_KEY를_같이_쓴다(monkeypatch):
    monkeypatch.delenv("EMBEDDING_API_KEY", raising=False)
    monkeypatch.setenv("AI_PROVIDER", "openai")
    monkeypatch.setenv("AI_API_KEY", "shared")
    assert config.embedding_api_key() == "shared"
    monkeypatch.setenv("AI_PROVIDER", "claude")
    assert config.embedding_api_key() == ""
