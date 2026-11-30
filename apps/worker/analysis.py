"""AI 분석: 기록 하나의 AI 정리글(핵심 1줄 + 요약 3개)을 만든다.

'AI 분석하기'·다시 분석·챗봇 요청 때만 한다. 저장할 때는 하지 않는다 (docs/spec/features/f04-process-index.md).
분석해도 되는지(다시 분석 조건, AI 활용 꺼짐 그룹)는 웹 서버가 먼저 판단하고 부른다.
"""

import json
import logging
import re
import time
import traceback
from pathlib import Path

import httpx

import config
import pipeline
from ai import text as ai_text
from index.base import VectorIndex
from stores.base import Record, RecordFile, RecordStore

logger = logging.getLogger(__name__)

# 메모·하이라이트는 정리하지 않는다
ANALYZABLE = {"memo", "highlight", "url", "video", "file", "capture"}

PROMPT = """아래 기록을 읽고 한국어로 정리해 줘.
- one_line: 이 기록의 핵심을 한 문장으로
- key_points: 중요한 내용 3개. 각각 짧은 한 문장
- 메모는 사용자가 이 기록을 저장한 이유다. 내용과 함께 검토한다
- 특정 직군의 관점이 아니라 일반적인 관점으로 쓴다
- 기록에 없는 내용은 지어내지 않는다
- 아래 형식의 JSON만 답한다 (설명, 코드 블록 없이)

{{"one_line": "...", "key_points": ["...", "...", "..."]}}

기록:
{material}"""


class AnalysisError(Exception):
    """정리글을 만들지 못함. 메시지는 로그에만 남긴다."""


# 응답을 읽다 연결이 끊기거나(ReadError) 연결하지 못한 일시적 네트워크 오류. 한 번 더 하면 대개 된다
TRANSIENT_ERRORS = (httpx.TransportError,)
WORKER_DIR = Path(__file__).resolve().parent


def analyze_record(record_id: str, store: RecordStore, index: VectorIndex) -> None:
    """일시적 네트워크 오류면 잠깐 쉬고 다시 한다 (config.ANALYSIS_ATTEMPTS). 끝내 안 되면 failed."""
    failure: Exception | None = None
    for attempt in range(1, config.ANALYSIS_ATTEMPTS + 1):
        try:
            _analyze_once(record_id, store, index)
            return
        except TRANSIENT_ERRORS as e:
            failure = e
            if attempt < config.ANALYSIS_ATTEMPTS:
                logger.info("record %s: 네트워크 오류로 다시 시도 (%s)", record_id, _where(e))
                time.sleep(config.ANALYSIS_RETRY_SECONDS)
        except Exception as e:
            failure = e
            break
    # 기록 내용이 섞일 수 있어 오류 글은 남기지 않고, 오류 종류와 난 자리(파일:함수)만 남긴다
    logger.warning("record %s: 분석 실패 (%s)", record_id, _where(failure))
    try:
        store.set_analysis_status(record_id, "failed")
    except Exception:
        # 실패도 저장하지 못하면 analyzing으로 남는다
        logger.exception("record %s: 분석 실패 상태 저장 실패", record_id)


def _where(e: Exception | None) -> str:
    """오류 종류와 이 서버 코드 안에서 마지막으로 지난 자리. 예) ReadError @ supabase.py:get_record"""
    if e is None:
        return "?"
    ours = [
        f
        for f in traceback.extract_tb(e.__traceback__)
        if Path(f.filename).resolve().is_relative_to(WORKER_DIR)
        and ".venv" not in Path(f.filename).parts
    ]
    at = f" @ {Path(ours[-1].filename).name}:{ours[-1].name}" if ours else ""
    return f"{type(e).__name__}{at}"


def _analyze_once(record_id: str, store: RecordStore, index: VectorIndex) -> None:
    # 처음 읽기도 여기서 한다: 여기서 끊겨도 다시 하거나 failed로 남는다 (analyzing으로 멈추지 않게)
    record = store.get_record(record_id)
    if record is None or record.status == "deleting":
        logger.info("record %s: 분석 대상 아님", record_id)
        return
    if record.record_type not in ANALYZABLE:
        # 웹이 analyzing으로 바꿔 두고 불렀으므로 그대로 두면 '분석 중'에 멈춘다 → '다시 시도'가 보이게
        logger.info("record %s: 분석하지 않는 형식 %s", record_id, record.record_type)
        store.fail_analyzing(record_id)
        return

    sources = read_sources(record, store)
    one_line, key_points = _summarize(record, sources)

    # 분석하는 동안 지워졌을 수 있어, 저장 직전에 다시 읽는다
    current = store.get_record(record_id)
    if current is None or current.status == "deleting":
        logger.info("record %s: 분석 중 삭제되어 멈춤", record_id)
        return
    # 기준 데이터(DB)를 먼저 쓰고 벡터를 그다음에 쓴다. 벡터에서 끊겨 다시 하면 둘 다 새로 쓴다
    store.save_analysis(record_id, one_line, key_points, record.original_context)
    index.replace_summary(current, "\n".join([one_line, *key_points]))


def read_sources(
    record: Record, store: RecordStore
) -> list[tuple[RecordFile | None, str]]:
    """글자를 다시 읽는다. 뽑은 글자는 저장하지 않으므로 분석할 때마다 원본에서 뽑는다."""
    if record.record_type == "video":
        # 수집앱이 넘긴 자막을 남겨 두었으면 그것을 쓴다 (배포 서버는 유튜브에서 다시 받지 못한다)
        try:
            kept = store.get_source_text(record.record_id)
        except Exception:
            logger.exception("record %s: 남겨 둔 자막 읽기 실패", record.record_id)
            kept = None
        if kept:
            return [(None, kept)]
    if record.record_type not in pipeline.FILE_RECORD_TYPES:
        return pipeline.extract_sources(record, [], store)
    files = store.list_files(record.record_id)
    try:
        return pipeline.extract_sources(record, files, store)
    except Exception:
        # 출처 링크가 있는 파일은 가공 뒤 원본이 지워져 있다. 출처 링크에서 다시 가져온다
        if not record.source_url:
            raise
        return [(None, pipeline.fetch_url_text(record.source_url))]


def _summarize(
    record: Record, sources: list[tuple[RecordFile | None, str]]
) -> tuple[str, list[str]]:
    material = _material(record, sources)
    if len(material) > config.ANALYSIS_MAX_CHARS:
        logger.info(
            "record %s: 글자 %d자 중 앞 %d자만 분석",
            record.record_id, len(material), config.ANALYSIS_MAX_CHARS,
        )
        material = material[: config.ANALYSIS_MAX_CHARS]
    answer = ai_text.generate_text("analysis", PROMPT.format(material=material))
    return _parse(answer)


def _material(record: Record, sources: list[tuple[RecordFile | None, str]]) -> str:
    parts = [
        f"제목: {record.title}" if record.title else None,
        f"주소: {record.source_url}" if record.source_url else None,
        f"메모: {record.original_context}" if record.original_context else None,
    ]
    for file, text in sources:
        if file:
            parts.append(f"\n[파일: {file.original_name}]")
        if text:
            parts.append(text)
    return "\n".join(p for p in parts if p)


def _parse(answer: str) -> tuple[str, list[str]]:
    # shortcut: 글로 받은 JSON을 검사한다, 형식 오류가 잦으면 회사별 구조화 출력(structured outputs)으로 바꾼다
    body = re.search(r"\{.*\}", answer, re.S)
    if not body:
        raise AnalysisError("JSON이 없음")
    try:
        data = json.loads(body.group())
    except json.JSONDecodeError as e:
        raise AnalysisError("JSON 형식 오류") from e
    one_line = data.get("one_line")
    key_points = data.get("key_points")
    texts = [one_line, *key_points] if isinstance(key_points, list) else [None]
    if len(texts) != 4 or not all(isinstance(t, str) and t.strip() for t in texts):
        raise AnalysisError("핵심 1줄과 요약 3개가 아님")
    return one_line.strip(), [p.strip() for p in key_points]
