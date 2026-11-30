"""가공 서버. 경로만 둔다. 가공 순서는 pipeline.py, 형식별 추출은 processors/ 에 있다."""

import hmac
import logging
import threading
from contextlib import asynccontextmanager
from functools import lru_cache

from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException

import config
from index.base import VectorIndex
from index.null import NullIndex
from analysis import analyze_record, read_sources
from pipeline import process_record, purge_trashed, reprocess_stale
from recommend import recommend_group
from schemas import (
    AnalyzeAccepted,
    AnalyzeRequest,
    Health,
    ProcessAccepted,
    ProcessRequest,
    RecommendRequest,
    RecommendResult,
)
from stores.base import RecordStore

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def _reprocess_on_start() -> None:
    """켜질 때 오래 멈춘 기록을 다시 처리한다. 실패해도 서버는 그대로 떠 있다."""
    try:
        reprocess_stale(get_store(), get_index())
    except Exception:
        logger.exception("멈춘 기록 다시 처리 실패")
    try:
        purge_trashed(get_store(), get_index())
    except Exception:
        logger.exception("보관 기간이 지난 기록 지우기 실패")


def _fail_interrupted_analyses() -> None:
    """분석은 이 서버 안에서만 도니, 켜질 때 analyzing인 기록은 끊긴 것이다 (잠들기·재배포).
    요청을 받기 전에 failed로 바꿔 화면이 '분석 중'에 멈추지 않고 '다시 시도'가 나오게 한다"""
    try:
        n = get_store().fail_analyzing()
        if n:
            logger.info("끊긴 AI 분석 %d개를 실패로 표시", n)
    except Exception:
        logger.exception("끊긴 AI 분석 정리 실패")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Supabase 기록만 대상 (memory는 서버를 띄울 때 비어 있다)
    if config.store_kind() != "memory":
        # 새 분석 요청보다 먼저 끝나야 해서 요청을 받기 전에 한다 (DB 요청 한 번)
        _fail_interrupted_analyses()
        # 시작과 /health 응답을 막지 않게 따로 돌린다
        threading.Thread(target=_reprocess_on_start, daemon=True).start()
    yield


app = FastAPI(title="Spacelog 가공 서버", lifespan=lifespan)


@lru_cache
def get_store() -> RecordStore:
    if config.store_kind() == "memory":
        from stores.memory import MemoryStore

        return MemoryStore()
    from stores.supabase import SupabaseStore

    return SupabaseStore()


@lru_cache
def get_index() -> VectorIndex:
    """QDRANT_URL이 있으면 Qdrant에 저장하고, 없으면 저장하지 않는다 (Qdrant 없이 로컬에서 띄울 때)."""
    url, api_key = config.qdrant_credentials()
    if not url:
        logger.warning("QDRANT_URL이 없어 벡터를 저장하지 않음 (NullIndex)")
        return NullIndex()
    if not config.embedding_api_key():
        # 키 값은 남기지 않는다. 이 상태로 가공하면 임베딩 단계에서 failed가 된다
        logger.warning("QDRANT_URL은 있는데 임베딩 키가 없음 (EMBEDDING_API_KEY)")
    from qdrant_client import QdrantClient

    from ai.embed import embed_texts
    from index.qdrant import QdrantIndex

    return QdrantIndex(QdrantClient(url=url, api_key=api_key or None), embed_texts)


def require_secret(x_worker_secret: str | None = Header(default=None)) -> None:
    secret = config.worker_secret()
    # 비밀값을 설정하지 않은 서버는 모든 요청을 거부한다 (열어 두지 않는다)
    if not secret or not hmac.compare_digest(
        secret.encode(), (x_worker_secret or "").encode()
    ):
        raise HTTPException(status_code=401, detail="X-Worker-Secret이 맞지 않음")


@app.get("/health")
def health() -> Health:
    return Health()


@app.post("/process", status_code=202, dependencies=[Depends(require_secret)])
def request_process(
    body: ProcessRequest,
    background: BackgroundTasks,
    store: RecordStore = Depends(get_store),
    index: VectorIndex = Depends(get_index),
) -> ProcessAccepted:
    """가공(글자 추출 + 원문 조각)을 맡긴다. 바로 응답하고 가공은 뒤에서 한다."""
    background.add_task(
        process_record, str(body.record_id), store, index, body.transcript
    )
    return ProcessAccepted(record_id=body.record_id)


@app.post("/analyze", status_code=202, dependencies=[Depends(require_secret)])
def request_analysis(
    body: AnalyzeRequest,
    background: BackgroundTasks,
    store: RecordStore = Depends(get_store),
    index: VectorIndex = Depends(get_index),
) -> AnalyzeAccepted:
    """AI 분석(핵심 1줄 + 요약 3개)을 맡긴다. 바로 응답하고 분석은 뒤에서 한다.

    analysis_status는 웹 서버가 analyzing으로 바꿔 두고 부른다. 끝나면 done 또는 failed가 된다.
    """
    background.add_task(analyze_record, str(body.record_id), store, index)
    return AnalyzeAccepted(record_id=body.record_id)


@app.post("/recommend", dependencies=[Depends(require_secret)])
def request_recommend(
    body: RecommendRequest,
    store: RecordStore = Depends(get_store),
) -> RecommendResult:
    """기록 상세 'AI 추천': 기존 그룹 중 하나를 골라 바로 돌려준다 (suggested_group_id에도 남김).

    글자를 원본·출처에서 다시 읽고 가공 후 추천과 같은 방법으로 고른다. 그룹은 옮기지 않는다.
    '분류 안 된 기록'이 아니거나 고르지 못하면 group_id None. 'AI 활용 꺼짐'·가공 전 거절은 웹 서버가 먼저 한다.
    일반 def라 FastAPI가 따로 스레드에서 돌린다 (글자 추출·AI가 서버를 막지 않게)
    """
    record_id = str(body.record_id)
    record = store.get_record(record_id)
    if record is None or record.status == "deleting":
        return RecommendResult(record_id=body.record_id)
    try:
        group_id = recommend_group(record, read_sources(record, store), store)
    except Exception as e:
        # 기록 내용이 섞일 수 있어 오류 종류만 남긴다. 웹은 '찾지 못했어요'를 보여 준다
        logger.warning("record %s: AI 추천 실패 (%s)", record_id, type(e).__name__)
        group_id = None
    return RecommendResult(record_id=body.record_id, group_id=group_id)
