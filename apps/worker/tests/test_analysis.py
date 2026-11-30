import json
import logging
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

import config
import pipeline
from ai import text as ai_text
from analysis import analyze_record
from main import app, get_index, get_store
from stores.base import Record, RecordFile
from stores.memory import MemoryStore

FIXTURES = Path(__file__).parent / "fixtures"
RECORD_ID = "3f2b8c1e-5d47-4a9b-8e6f-1c2d3e4f5a6b"
GOOD = json.dumps(
    {"one_line": "핵심 한 줄", "key_points": ["요약 1", "요약 2", "요약 3"]},
    ensure_ascii=False,
)


class RecordingIndex:
    def __init__(self):
        self.summaries: dict[str, str] = {}

    def replace_chunks(self, record, chunks):
        pass

    def replace_summary(self, record, text):
        self.summaries[record.record_id] = text


def record(**over) -> Record:
    base = dict(
        record_id="r1", owner_id="u1", group_id="g1", record_type="file",
        status="done", original_context="회의 준비용",
    )
    return Record(**{**base, **over})


def txt(n=1) -> tuple[RecordFile, bytes]:
    f = RecordFile(f"f{n}", n, "sample.txt", f"u1/r1/f{n}.txt", "txt")
    return f, (FIXTURES / "sample.txt").read_bytes()


@pytest.fixture
def store(monkeypatch):
    monkeypatch.setenv("AI_API_KEY", "test-key")
    return MemoryStore()


@pytest.fixture
def index():
    return RecordingIndex()


def answer(monkeypatch, text):
    prompts = []

    def fake(task, prompt):
        prompts.append((task, prompt))
        return text

    monkeypatch.setattr(ai_text, "generate_text", fake)
    return prompts


def test_파일과_메모를_함께_보내고_정리글을_저장한다(store, index, monkeypatch):
    prompts = answer(monkeypatch, GOOD)
    store.add(record(), [txt()])
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "done"
    assert store.analyses["r1"] == {
        "summary": "핵심 한 줄",
        "summary_detail": {
            "one_line": "핵심 한 줄",
            "key_points": ["요약 1", "요약 2", "요약 3"],
        },
        "analyzed_context": "회의 준비용",
    }
    assert index.summaries["r1"] == "핵심 한 줄\n요약 1\n요약 2\n요약 3"
    task, prompt = prompts[0]
    assert task == "analysis"
    assert "두 번째 문단" in prompt and "메모: 회의 준비용" in prompt
    assert "sample.txt" in prompt


def test_코드_블록에_싸인_답도_읽는다(store, index, monkeypatch):
    answer(monkeypatch, f"```json\n{GOOD}\n```")
    store.add(record(), [txt()])
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "done"


@pytest.mark.parametrize(
    "text",
    [
        "",
        "정리하지 못했어요",
        "{깨진 JSON",
        json.dumps({"one_line": "한 줄", "key_points": ["하나", "둘"]}),
        json.dumps({"one_line": "", "key_points": ["하나", "둘", "셋"]}),
        json.dumps({"one_line": "한 줄", "key_points": "하나"}),
    ],
)
def test_답이_없거나_형식이_다르면_failed다(store, index, monkeypatch, text):
    answer(monkeypatch, text)
    store.add(record(), [txt()])
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "failed"
    assert store.analyses == {} and index.summaries == {}


def test_메모와_하이라이트는_본문으로_분석한다(store, index, monkeypatch):
    prompts = answer(monkeypatch, GOOD)
    store.add(record(record_id="memo", record_type="memo", information_content="회의에서 나온 우주 정거장 아이디어"))
    store.add(record(record_id="hl", record_type="highlight", information_content="밑줄 그은 문장"))
    for record_id in ("memo", "hl"):
        analyze_record(record_id, store, index)
    assert "회의에서 나온 우주 정거장 아이디어" in prompts[0][1]
    assert "밑줄 그은 문장" in prompts[1][1]
    assert set(store.analyses) == {"memo", "hl"}


def test_챗봇_답_기록과_삭제_중인_기록은_건드리지_않는다(store, index, monkeypatch):
    prompts = answer(monkeypatch, GOOD)
    store.add(record(record_id="chat", record_type="chat", information_content="답"))
    store.add(record(record_id="del", status="deleting"), [txt()])
    for record_id in ("chat", "del", "없는-기록"):
        analyze_record(record_id, store, index)
    assert prompts == [] and store.analysis_status == {}


def test_분석하지_않는_형식을_analyzing으로_받으면_실패로_바꾼다(store, index, monkeypatch):
    prompts = answer(monkeypatch, GOOD)
    store.add(record(record_id="chat", record_type="chat", information_content="답"))
    store.analysis_status["chat"] = "analyzing"
    analyze_record("chat", store, index)
    # '분석 중'에 멈추지 않고 '다시 시도'가 보이게
    assert prompts == [] and store.analysis_status["chat"] == "failed"


def test_켜질_때_끊긴_분석은_실패로_바꾸고_나머지는_그대로(store, monkeypatch):
    import main

    for rid, s in (("a", "analyzing"), ("b", "done"), ("c", "analyzing"), ("d", "none")):
        store.add(record(record_id=rid))
        store.analysis_status[rid] = s
    monkeypatch.setattr(main, "get_store", lambda: store)
    main._fail_interrupted_analyses()
    assert store.analysis_status == {"a": "failed", "b": "done", "c": "failed", "d": "none"}
    # 한 기록만 고르면 그 기록만
    store.analysis_status["a"] = "analyzing"
    store.analysis_status["c"] = "analyzing"
    assert store.fail_analyzing("a") == 1
    assert store.analysis_status["a"] == "failed" and store.analysis_status["c"] == "analyzing"


def test_분석하는_동안_지워진_기록에는_저장하지_않는다(store, index, monkeypatch):
    def delete_while_analyzing(task, prompt):
        store.records["r1"].status = "deleting"
        return GOOD

    monkeypatch.setattr(ai_text, "generate_text", delete_while_analyzing)
    store.add(record(), [txt()])
    analyze_record("r1", store, index)
    assert store.analyses == {} and index.summaries == {}


def test_링크_기록은_원문을_다시_가져와_분석한다(store, index, monkeypatch):
    prompts = answer(monkeypatch, GOOD)
    monkeypatch.setattr(pipeline, "fetch_url_text", lambda url: "기사 본문")
    store.add(record(record_type="url", source_url="https://example.com/a"))
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "done" and "기사 본문" in prompts[0][1]


def test_영상은_남겨_둔_자막으로_분석하고_유튜브에_가지_않는다(store, index, monkeypatch):
    def must_not_call(url):
        raise AssertionError("유튜브를 부르면 안 됨")

    prompts = answer(monkeypatch, GOOD)
    monkeypatch.setattr(pipeline, "fetch_transcript", must_not_call)
    store.add(record(record_type="video", source_url="https://youtu.be/abc"))
    store.save_source_text("r1", "남겨 둔 자막")
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "done" and "남겨 둔 자막" in prompts[0][1]


def test_남겨_둔_자막이_없거나_읽지_못하면_전처럼_가져온다(store, index, monkeypatch):
    prompts = answer(monkeypatch, GOOD)
    monkeypatch.setattr(pipeline, "fetch_transcript", lambda url: "서버가 받은 자막")
    store.add(record(record_type="video", source_url="https://youtu.be/abc"))
    analyze_record("r1", store, index)
    assert "서버가 받은 자막" in prompts[0][1]

    def broken(record_id):
        raise RuntimeError("테이블 없음")

    monkeypatch.setattr(store, "get_source_text", broken)
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "done" and "서버가 받은 자막" in prompts[1][1]


def test_원본이_지워진_출처_링크_파일은_출처에서_다시_가져온다(store, index, monkeypatch):
    prompts = answer(monkeypatch, GOOD)
    monkeypatch.setattr(pipeline, "fetch_url_text", lambda url: "출처 본문")
    f, _ = txt()
    store.add(record(source_url="https://example.com/a"), [(f, b"")])
    store.blobs.clear()  # 가공 뒤 원본이 지워진 상태
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "done" and "출처 본문" in prompts[0][1]


def test_원본도_출처도_없으면_failed다(store, index, monkeypatch):
    answer(monkeypatch, GOOD)
    f, _ = txt()
    store.add(record(), [(f, b"")])
    store.blobs.clear()
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "failed"


class FlakyIndex(RecordingIndex):
    """요약본 벡터 저장이 앞의 n번은 연결이 끊긴다 (httpx.ReadError)"""

    def __init__(self, fails):
        super().__init__()
        self.fails = fails

    def replace_summary(self, record, text):
        if self.fails:
            self.fails -= 1
            raise httpx.ReadError("connection closed")
        super().replace_summary(record, text)


def test_일시적_네트워크_오류는_한_번_다시_해서_done(store, monkeypatch, caplog):
    monkeypatch.setattr(config, "ANALYSIS_RETRY_SECONDS", 0)
    caplog.set_level(logging.INFO, logger="analysis")
    prompts = answer(monkeypatch, GOOD)
    store.add(record(), [txt()])
    flaky = FlakyIndex(fails=1)
    analyze_record("r1", store, flaky)
    assert store.analysis_status["r1"] == "done"
    assert "r1" in flaky.summaries and len(prompts) == 2
    assert "ReadError @ test_analysis.py:replace_summary" in caplog.text


def test_다시_해도_끊기면_failed고_난_자리를_남긴다(store, monkeypatch, caplog):
    monkeypatch.setattr(config, "ANALYSIS_RETRY_SECONDS", 0)
    answer(monkeypatch, GOOD)
    store.add(record(), [txt()])
    analyze_record("r1", store, FlakyIndex(fails=5))
    assert store.analysis_status["r1"] == "failed"
    assert "분석 실패 (ReadError @ test_analysis.py:replace_summary)" in caplog.text


def test_처음_읽다_끊겨도_analyzing으로_멈추지_않는다(store, index, monkeypatch):
    monkeypatch.setattr(config, "ANALYSIS_RETRY_SECONDS", 0)
    answer(monkeypatch, GOOD)
    store.add(record(), [txt()])

    def broken(record_id):
        raise httpx.ConnectError("no route")

    monkeypatch.setattr(store, "get_record", broken)
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "failed"


def test_다시_해도_안_되는_오류는_바로_failed(store, index, monkeypatch):
    prompts = answer(monkeypatch, "JSON이 아닌 답")
    store.add(record(), [txt()])
    analyze_record("r1", store, index)
    assert store.analysis_status["r1"] == "failed" and len(prompts) == 1


def test_긴_글은_상한까지만_보낸다(store, index, monkeypatch):
    prompts = answer(monkeypatch, GOOD)
    monkeypatch.setattr(pipeline, "fetch_url_text", lambda url: "가" * 100_000)
    store.add(record(record_type="url", source_url="https://example.com/a"))
    analyze_record("r1", store, index)
    assert prompts[0][1].count("가") < 60_001


# ── API ──────────────────────────────────────────────


@pytest.fixture
def api(store, index, monkeypatch):
    monkeypatch.setenv("WORKER_SECRET", "test-secret")
    app.dependency_overrides[get_store] = lambda: store
    app.dependency_overrides[get_index] = lambda: index
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_analyze는_비밀값이_다르면_401(api):
    body = {"record_id": RECORD_ID}
    assert api.post("/analyze", json=body).status_code == 401
    wrong = {"X-Worker-Secret": "wrong"}
    assert api.post("/analyze", json=body, headers=wrong).status_code == 401


def test_analyze는_202로_받고_뒤에서_분석한다(api, store, monkeypatch):
    answer(monkeypatch, GOOD)
    f = RecordFile("f1", 1, "sample.txt", "u1/r1/f1.txt", "txt")
    store.add(
        record(record_id=RECORD_ID), [(f, (FIXTURES / "sample.txt").read_bytes())]
    )
    response = api.post(
        "/analyze",
        json={"record_id": RECORD_ID},
        headers={"X-Worker-Secret": "test-secret"},
    )
    assert response.status_code == 202
    assert response.json() == {"record_id": RECORD_ID, "accepted": True}
    assert store.analysis_status[RECORD_ID] == "done"
