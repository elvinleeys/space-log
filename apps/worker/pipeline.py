"""자동 가공 순서: 글자 추출 → 원문 조각 → 벡터 저장 자리 → 상태 변경 → 그룹 추천.

일반 def로 둔다. OCR·PDF 추출이 오래 걸려 async def 안에서 돌리면 서버 전체가 멈춘다.
실행 방식(BackgroundTasks, 대기열 등)은 이 함수를 부르는 쪽에서 정한다.
"""

import logging

import config
from chunking import split_chunks
from index.base import Chunk, VectorIndex
from processors import ProcessingError, extract_file_text
from processors.url import FetchError, fetch_url_text
from processors.video import fetch_transcript
from recommend import recommend_group
from stores.base import Record, RecordFile, RecordStore

logger = logging.getLogger(__name__)

# 가공을 시작해도 되는 상태. processing은 처리 중에 서버가 꺼져 남은 기록, failed는 다시 시도
PROCESSABLE = {"queued", "processing", "failed"}
FILE_RECORD_TYPES = {"file", "capture"}


def process_record(
    record_id: str,
    store: RecordStore,
    index: VectorIndex,
    transcript: str | None = None,
) -> None:
    """transcript는 수집앱이 받아 보낸 영상 자막이다. 있으면 유튜브에 가지 않고 그 글을 쓴다."""
    record = store.get_record(record_id)
    if record is None or record.status not in PROCESSABLE:
        logger.info("record %s: 가공 대상 아님 (%s)", record_id, record and record.status)
        return

    store.set_status(record_id, "processing")
    try:
        files = (
            store.list_files(record_id)
            if record.record_type in FILE_RECORD_TYPES
            else []
        )
        received = record.record_type == "video" and bool(transcript and transcript.strip())
        if received:
            sources = [(None, transcript)]
            logger.info("record %s: 받은 자막 %d자 사용", record_id, len(transcript))
        else:
            sources = _sources_or_link_only(record, files, store)
        chunks = _to_chunks(record, sources)

        # 가공하는 동안 지워졌거나 그룹이 바뀌었을 수 있어, 저장 직전에 다시 읽는다
        current = store.get_record(record_id)
        if current is None or current.status == "deleting":
            logger.info("record %s: 가공 중 삭제되어 멈춤", record_id)
            return
        index.replace_chunks(current, chunks)
        if index.embedding_model:
            store.set_embedding_model(record_id, index.embedding_model)
        store.set_status(record_id, "done")
    except ProcessingError as e:
        store.set_status(record_id, "failed", str(e))
        return
    except Exception:
        logger.exception("record %s: 가공 실패", record_id)
        store.set_status(record_id, "failed", "가공 중 오류가 발생함")
        return

    # 출처 링크가 있는 파일은 원본을 지우고 출처 링크로 본다. 실패한 기록은 여기까지 오지 않는다
    if current.source_url and files:
        try:
            store.delete_files([f.file_path for f in files])
        except Exception:
            logger.exception("record %s: 원본 삭제 실패 (기록은 done)", record_id)

    # 받은 자막은 다시 가져올 수 없어(배포 서버는 유튜브가 막는다) AI 분석·추천용으로 남긴다.
    # 분석이 읽는 길이까지만 넣는다. 실패해도 기록은 done으로 둔다 (그때는 분석만 안 된다)
    if received:
        try:
            kept = transcript[: config.ANALYSIS_MAX_CHARS]
            store.save_source_text(record_id, kept)
            logger.info("record %s: 자막 %d자 저장", record_id, len(kept))
        except Exception:
            logger.exception("record %s: 자막 저장 실패 (기록은 done)", record_id)

    # 추천은 덧붙이는 일이다. 실패해도 기록은 done으로 둔다
    try:
        recommend_group(current, sources, store)
    except Exception:
        logger.exception("record %s: 그룹 추천 실패 (기록은 done)", record_id)


def reprocess_stale(store: RecordStore, index: VectorIndex) -> int:
    """오래 queued·processing에 멈춘 기록을 다시 처리한다. 가공 서버가 켜질 때(잠에서 깰 때 포함) 한 번 부른다.

    웹의 가공 요청은 서버가 잠든 사이 놓칠 수 있고, 처리 중에 서버가 꺼지면 processing으로 남는다.
    process_record는 같은 기록을 여러 번 처리해도 결과가 같다 (멱등). 처리한 개수를 돌려준다
    """
    ids = store.list_stale(config.STALE_MINUTES, config.STALE_LIMIT)
    if ids:
        logger.info("멈춘 기록 %d개 다시 처리", len(ids))
    for record_id in ids:
        process_record(record_id, store, index)
    return len(ids)


def purge_trashed(store: RecordStore, index: VectorIndex) -> int:
    """AI(MCP)가 지운 지 30일이 지난 기록을 기록 삭제 절차로 지운다: deleting → 벡터 → Storage 파일 → DB.

    가공 서버가 켜질 때(잠에서 깰 때 포함) 한 번 부른다. 한 기록이 실패해도 다음 기록은 계속하고,
    실패한 기록은 trashed_at이 남아 다음에 다시 지운다. 지운 개수를 돌려준다
    """
    done = 0
    for record_id in store.list_trashed(config.TRASH_DAYS, config.TRASH_LIMIT):
        try:
            store.mark_deleting(record_id)
            index.delete_record(record_id)
            store.delete_files([f.file_path for f in store.list_files(record_id)])
            store.delete_record(record_id)
            done += 1
        except Exception as e:
            logger.warning("record %s: 보관 기록 지우기 실패 (%s)", record_id, type(e).__name__)
    if done:
        logger.info("보관 기간이 지난 기록 %d개 지움", done)
    return done


Source = tuple[RecordFile | None, str]


def extract_sources(
    record: Record, files: list[RecordFile], store: RecordStore
) -> list[Source]:
    """(파일, 뽑은 글자) 묶음을 만든다. 파일 없는 기록은 파일 자리가 None인 묶음 하나."""
    kind = record.record_type
    if kind in FILE_RECORD_TYPES:
        sources = [
            (f, extract_file_text(f.file_type, store.download(f.file_path)))
            for f in files
        ]
    elif kind == "url":
        try:
            sources = [(None, fetch_url_text(record.source_url or ""))]
        except FetchError as e:
            # 못 읽는 링크는 실패로 두지 않고 제목·주소·메모로 가공을 끝낸다
            logger.info("record %s: 원문 없음 (%s)", record.record_id, e)
            sources = [(None, "")]
    elif kind == "video":
        sources = [(None, fetch_transcript(record.source_url or ""))]
    else:  # memo, highlight
        sources = [(None, record.information_content or "")]
    return sources


def _sources_or_link_only(
    record: Record, files: list[RecordFile], store: RecordStore
) -> list[Source]:
    """원문을 못 가져온 링크·영상은 실패로 두지 않고 링크만 저장한다 (글을 비우면 제목·주소·메모가 재료가 된다).

    AI 분석(analysis.py)은 extract_sources를 그대로 쓴다. 요약할 글이 없으면 거기서는 실패가 맞다.
    """
    try:
        sources = extract_sources(record, files, store)
    except ProcessingError as e:
        if record.record_type != "video":
            raise
        # 자막이 없거나 유튜브가 서버를 막은 경우
        logger.info("record %s: 자막 없음 (%s)", record.record_id, e)
        return [(None, "")]
    if record.record_type == "url":
        # 로그인 벽·빈 껍데기 페이지는 사이트 이름 정도만 나온다. 원문이 없는 것으로 본다
        sources = [
            (f, text if len(text.strip()) >= config.MIN_PAGE_TEXT else "")
            for f, text in sources
        ]
    return sources


def _to_chunks(record: Record, sources: list[Source]) -> list[Chunk]:
    chunks: list[Chunk] = []
    for file, text in sources:
        # 글자가 없으면(글자 없는 사진, 못 읽는 링크) 제목·파일 이름·주소·메모를 재료로 쓴다
        texts = split_chunks(text) or split_chunks(_fallback_text(record, file))
        chunks += [
            Chunk(file_id=file.file_id if file else None, chunk_index=i, text=t)
            for i, t in enumerate(texts)
        ]
    return chunks


def _fallback_text(record: Record, file: RecordFile | None) -> str:
    parts = [
        record.title,
        file.original_name if file else None,
        record.source_url,
        record.original_context,
    ]
    return "\n".join(p for p in parts if p)
