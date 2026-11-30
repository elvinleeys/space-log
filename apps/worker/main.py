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
from analysis import analyze_record
from pipeline import process_record, reprocess_stale
from schemas import (
    AnalyzeAccepted,
    AnalyzeRequest,
    Health,
    ProcessAccepted,
    ProcessRequest,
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


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Supabase 기록만 대상 (memory는 서버를 띄울 때 비어 있다). 시작과 /health 응답을 막지 않게 따로 돌린다
    if config.store_kind() != "memory":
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
