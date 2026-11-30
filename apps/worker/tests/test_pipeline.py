from pathlib import Path

import pytest

import config
import pipeline
from index.base import Chunk
from pipeline import process_record
from processors import ProcessingError
from processors.url import FetchError
from stores.base import Record, RecordFile
from stores.memory import MemoryStore

FIXTURES = Path(__file__).parent / "fixtures"


class RecordingIndex:
    """받은 조각을 기억하는 가짜 벡터 저장. 실제처럼 기존 조각을 지우고 새로 넣는다."""

    embedding_model = "test-embedding"

    def __init__(self):
        self.saved: dict[str, list[Chunk]] = {}
        self.group_ids: dict[str, str] = {}

    def replace_chunks(self, record, chunks):
        self.saved[record.record_id] = chunks
        self.group_ids[record.record_id] = record.group_id

    def delete_record(self, record_id):
        self.saved.pop(record_id, None)
        self.deleted = [*getattr(self, "deleted", []), record_id]


def record(**over) -> Record:
    base = dict(
        record_id="r1", owner_id="u1", group_id="g1", record_type="memo",
        status="queued", information_content="메모 본문",
    )
    return Record(**{**base, **over})


def file(n: int, name: str, kind: str) -> tuple[RecordFile, bytes]:
    f = RecordFile(f"f{n}", n, name, f"u1/r1/f{n}.{kind}", kind)
    return f, (FIXTURES / name).read_bytes()


@pytest.fixture
def store():
    return MemoryStore()


@pytest.fixture
def index():
    return RecordingIndex()


def test_메모_기록은_queued에서_processing을_거쳐_done이_된다(store, index):
    store.add(record())
    process_record("r1", store, index)
    assert store.history["r1"] == ["processing", "done"]
    assert [c.text for c in index.saved["r1"]] == ["메모 본문"]
    assert index.saved["r1"][0].file_id is None
    # 벡터를 만든 모델을 DB에 남긴다
    assert store.embedding_models["r1"] == "test-embedding"


def test_없는_기록과_가공_대상이_아닌_상태는_건드리지_않는다(store, index):
    process_record("없는-기록", store, index)
    for status in ("uploading", "deleting", "done"):
        store.add(record(record_id=status, status=status))
        process_record(status, store, index)
        assert store.records[status].status == status
    assert index.saved == {} and store.history == {}


def test_실패한_기록과_processing에_남은_기록은_다시_처리한다(store, index):
    for status in ("failed", "processing"):
        store.add(record(record_id=status, status=status))
        process_record(status, store, index)
        assert store.records[status].status == "done"


def test_파일이_여러_개면_파일마다_조각을_만든다(store, index):
    store.add(
        record(record_type="file", information_content=None),
        [file(1, "sample.txt", "txt"), file(2, "sample.pdf", "pdf")],
    )
    process_record("r1", store, index)
    chunks = index.saved["r1"]
    assert [(c.file_id, c.chunk_index) for c in chunks] == [("f1", 0), ("f2", 0)]
    assert "두 번째 문단" in chunks[0].text and "Hello Spacelog PDF" in chunks[1].text
    assert store.records["r1"].status == "done"


def test_출처_링크가_있는_파일은_done_뒤에_원본을_지운다(store, index):
    store.add(
        record(record_type="file", source_url="https://example.com/a"),
        [file(1, "sample.txt", "txt")],
    )
    process_record("r1", store, index)
    assert store.records["r1"].status == "done" and store.blobs == {}


def test_출처_링크가_없는_파일은_원본을_남긴다(store, index):
    store.add(record(record_type="capture"), [file(1, "sample.txt", "txt")])
    process_record("r1", store, index)
    assert store.records["r1"].status == "done" and "u1/r1/f1.txt" in store.blobs


def test_가공에_실패하면_failed와_이유를_남기고_원본은_지우지_않는다(store, index):
    broken = RecordFile("f1", 1, "깨진.pdf", "u1/r1/f1.pdf", "pdf")
    store.add(
        record(record_type="file", source_url="https://example.com/a"),
        [(broken, b"not a pdf")],
    )
    process_record("r1", store, index)
    assert store.records["r1"].status == "failed"
    assert store.errors["r1"] == "PDF를 읽지 못함"
    assert "u1/r1/f1.pdf" in store.blobs and index.saved == {}


def test_예상하지_못한_오류도_failed로_남긴다(store, index, monkeypatch):
    def boom(*_):
        raise RuntimeError("내부 오류 상세")

    monkeypatch.setattr(pipeline, "extract_file_text", boom)
    store.add(record(record_type="file"), [file(1, "sample.txt", "txt")])
    process_record("r1", store, index)
    assert store.records["r1"].status == "failed"
    # 내부 오류 내용은 사용자에게 보이는 칸에 넣지 않는다
    assert store.errors["r1"] == "가공 중 오류가 발생함"


def test_글자가_없는_파일은_제목과_파일_이름과_메모로_done이_된다(store, index):
    empty = RecordFile("f1", 1, "빈 사진.txt", "u1/r1/f1.txt", "txt")
    store.add(
        record(record_type="file", title="회의 사진", original_context="화이트보드"),
        [(empty, b"")],
    )
    process_record("r1", store, index)
    assert [c.text for c in index.saved["r1"]] == ["회의 사진\n빈 사진.txt\n화이트보드"]
    assert store.records["r1"].status == "done"


def test_원문을_못_가져온_링크는_제목과_주소와_메모로_done이_된다(store, index, monkeypatch):
    def fail(url):
        raise FetchError("원문 응답 403")

    monkeypatch.setattr(pipeline, "fetch_url_text", fail)
    store.add(
        record(
            record_type="url", information_content=None, title="유료 기사",
            source_url="https://example.com/paid", original_context="나중에 읽기",
        )
    )
    process_record("r1", store, index)
    assert [c.text for c in index.saved["r1"]] == [
        "유료 기사\nhttps://example.com/paid\n나중에 읽기"
    ]
    assert store.records["r1"].status == "done"


def test_링크의_원문은_조각으로_나뉜다(store, index, monkeypatch):
    monkeypatch.setattr(pipeline, "fetch_url_text", lambda url: "가" * 1500)
    store.add(record(record_type="url", source_url="https://example.com/a"))
    process_record("r1", store, index)
    assert [c.chunk_index for c in index.saved["r1"]] == [0, 1]


def test_자막을_못_가져온_영상은_링크만_저장해_done이_된다(store, index, monkeypatch):
    def no_transcript(url):
        raise ProcessingError("영상의 자막을 찾지 못함")

    monkeypatch.setattr(pipeline, "fetch_transcript", no_transcript)
    store.add(
        record(
            record_type="video", information_content=None, title=None,
            source_url="https://youtu.be/abc", original_context="강의 영상",
        )
    )
    process_record("r1", store, index)
    assert [c.text for c in index.saved["r1"]] == ["https://youtu.be/abc\n강의 영상"]
    assert store.records["r1"].status == "done"
    assert store.errors["r1"] is None


def test_원문이_거의_없는_링크는_그_글_대신_제목과_주소와_메모를_쓴다(store, index, monkeypatch):
    monkeypatch.setattr(pipeline, "fetch_url_text", lambda url: "Instagram")
    store.add(
        record(
            record_type="url", information_content=None, title=None,
            source_url="https://www.instagram.com/p/abc", original_context="참고 사진",
        )
    )
    process_record("r1", store, index)
    assert [c.text for c in index.saved["r1"]] == [
        "https://www.instagram.com/p/abc\n참고 사진"
    ]
    assert store.records["r1"].status == "done"


def test_짧은_메모는_그대로_조각이_된다(store, index):
    store.add(record(record_type="memo", information_content="안녕"))
    process_record("r1", store, index)
    assert [c.text for c in index.saved["r1"]] == ["안녕"]


def test_수집앱이_보낸_자막이_있으면_유튜브에_가지_않고_그_글을_쓴다(store, index, monkeypatch):
    def must_not_call(url):
        raise AssertionError("유튜브를 부르면 안 됨")

    monkeypatch.setattr(pipeline, "fetch_transcript", must_not_call)
    store.add(record(record_type="video", source_url="https://youtu.be/abc"))
    process_record("r1", store, index, "수집앱이 받은 자막")
    assert [c.text for c in index.saved["r1"]] == ["수집앱이 받은 자막"]
    assert store.records["r1"].status == "done"
    # 다시 가져올 수 없는 글이라 AI 분석용으로 남긴다
    assert store.source_texts["r1"] == "수집앱이 받은 자막"


def test_남기는_자막은_분석이_읽는_길이까지만이다(store, index, monkeypatch):
    monkeypatch.setattr(config, "ANALYSIS_MAX_CHARS", 10)
    store.add(record(record_type="video", source_url="https://youtu.be/abc"))
    process_record("r1", store, index, "가" * 25)
    assert store.source_texts["r1"] == "가" * 10


def test_자막을_남기지_못해도_기록은_done이다(store, index, monkeypatch):
    def broken(record_id, text):
        raise RuntimeError("테이블 없음")

    monkeypatch.setattr(store, "save_source_text", broken)
    store.add(record(record_type="video", source_url="https://youtu.be/abc"))
    process_record("r1", store, index, "수집앱이 받은 자막")
    assert store.records["r1"].status == "done"


def test_자막은_영상_기록에만_쓰고_비어_있으면_전처럼_가져온다(store, index, monkeypatch):
    monkeypatch.setattr(pipeline, "fetch_transcript", lambda url: "서버가 받은 자막")
    store.add(record(record_type="video", source_url="https://youtu.be/abc"))
    process_record("r1", store, index, "  ")
    assert [c.text for c in index.saved["r1"]] == ["서버가 받은 자막"]
    # 서버가 직접 받은 자막과 영상이 아닌 기록의 글은 남기지 않는다
    assert store.source_texts == {}

    store.add(record(record_id="r2", record_type="memo", information_content="메모 글"))
    process_record("r2", store, index, "엉뚱한 자막")
    assert [c.text for c in index.saved["r2"]] == ["메모 글"]


def test_영상에서_얻은_글은_조각이_된다(store, index, monkeypatch):
    monkeypatch.setattr(pipeline, "fetch_transcript", lambda url: "영상 자막 글")
    store.add(record(record_type="video", source_url="https://youtu.be/abc"))
    process_record("r1", store, index)
    assert [c.text for c in index.saved["r1"]] == ["영상 자막 글"]


def test_가공_중에_지워진_기록은_저장하지_않고_멈춘다(store, index, monkeypatch):
    def delete_while_processing(url):
        store.records["r1"].status = "deleting"
        return "원문"

    monkeypatch.setattr(pipeline, "fetch_url_text", delete_while_processing)
    store.add(record(record_type="url", source_url="https://example.com/a"))
    process_record("r1", store, index)
    assert store.records["r1"].status == "deleting" and index.saved == {}


def test_저장_직전의_그룹을_벡터_저장에_넘긴다(store, index, monkeypatch):
    def move_group(url):
        store.records["r1"].group_id = "g2"
        return "원문"

    monkeypatch.setattr(pipeline, "fetch_url_text", move_group)
    store.add(record(record_type="url", source_url="https://example.com/a"))
    process_record("r1", store, index)
    assert index.group_ids["r1"] == "g2"


def test_두_번_처리해도_결과가_같다(store, index):
    store.add(record())
    process_record("r1", store, index)
    first = index.saved["r1"]
    store.records["r1"].status = "queued"
    process_record("r1", store, index)
    assert index.saved["r1"] == first and store.records["r1"].status == "done"


def _age(store, record_id, minutes):
    from datetime import UTC, datetime, timedelta

    store.created_at[record_id] = datetime.now(UTC) - timedelta(minutes=minutes)


def test_오래_멈춘_queued_processing만_오래된_것부터_찾는다(store):
    store.add(record(record_id="old", status="queued"))
    store.add(record(record_id="older", status="processing"))
    store.add(record(record_id="new", status="queued"))
    store.add(record(record_id="done", status="done"))
    store.add(record(record_id="del", status="deleting"))
    for rid, m in (("old", 10), ("older", 30), ("done", 30), ("del", 30)):
        _age(store, rid, m)
    assert store.list_stale(2, 20) == ["older", "old"]
    assert store.list_stale(2, 1) == ["older"]


def test_켜질_때_멈춘_기록을_다시_처리해_done으로_만든다(store, index):
    store.add(record(record_id="stuck", status="queued"))
    store.add(record(record_id="fresh", status="queued"))
    _age(store, "stuck", 10)
    assert pipeline.reprocess_stale(store, index) == 1
    assert store.records["stuck"].status == "done"
    # 방금 들어온 기록은 웹 요청이 곧 처리하므로 건드리지 않는다
    assert store.records["fresh"].status == "queued"


def test_보관_30일이_지난_기록만_지운다(store, index):
    from datetime import UTC, datetime, timedelta

    store.add(record(record_id="old"), [file(1, "sample.txt", "txt")])
    store.add(record(record_id="recent"))
    store.add(record(record_id="kept"))
    now = datetime.now(UTC)
    store.trashed_at["old"] = now - timedelta(days=31)
    store.trashed_at["recent"] = now - timedelta(days=3)
    blob = store.list_files("old")[0].file_path
    assert pipeline.purge_trashed(store, index) == 1
    # 기록 삭제 절차: deleting → 벡터 → Storage → DB
    assert "old" not in store.records and blob not in store.blobs
    assert index.deleted == ["old"]
    assert set(store.records) == {"recent", "kept"}


def test_보관_기록_지우기가_하나_실패해도_다음은_지운다(store, index):
    from datetime import UTC, datetime, timedelta

    class Flaky:
        deleted: list[str] = []

        def delete_record(self, record_id):
            if record_id == "a":
                raise RuntimeError("qdrant down")
            self.deleted.append(record_id)

    for rid, days in (("a", 40), ("b", 35)):
        store.add(record(record_id=rid))
        store.trashed_at[rid] = datetime.now(UTC) - timedelta(days=days)
    assert pipeline.purge_trashed(store, Flaky()) == 1
    # 실패한 기록은 남아 다음에 다시 지운다
    assert "a" in store.records and "b" not in store.records
    assert store.list_trashed(30, 50) == ["a"]
