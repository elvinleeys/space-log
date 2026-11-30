"""환경변수와 설정값은 여기서만 읽는다."""

import os

# 원문 조각 하나의 글자 수 (문단을 이 크기 안팎으로 묶는다)
CHUNK_SIZE = 1000

# 주소에서 원문을 가져올 때의 제한
FETCH_TIMEOUT_SECONDS = 10
FETCH_MAX_BYTES = 5 * 1024 * 1024
FETCH_MAX_REDIRECTS = 5
# 가져온 원문이 이보다 짧으면(공백 제외) 원문이 없는 것으로 보고 링크만 저장한다
MIN_PAGE_TEXT = 50

# 이미지가 무엇을 담고 있는지 AI 설명을 받을지 (processors/vision.py). False면 그림 속 글자(OCR)만 쓴다
IMAGE_DESCRIPTION_ENABLED = True
# 그림 설명에 보내는 그림의 긴 변
VISION_MAX_EDGE = 1536

# AI 답을 기다리는 시간 (그림 설명, 그룹 추천, AI 분석)
AI_TIMEOUT_SECONDS = 30
# AI에 보내는 글자 수 상한. 넘는 부분은 보내지 않는다 (비용과 답 속도)
RECOMMEND_MAX_CHARS = 4000
ANALYSIS_MAX_CHARS = 60000
# AI 분석: 일시적 네트워크 오류(연결 끊김 등)면 몇 번까지 할지, 다시 하기 전 쉬는 시간(초)
ANALYSIS_ATTEMPTS = 2
ANALYSIS_RETRY_SECONDS = 2

# svg에서 글자가 안 나올 때 그림으로 바꿔 OCR로 읽을지. 지금은 끈다 (파일 안의 글자만 뽑는다. 그림 설명은 위 설정을 따른다)
SVG_OCR_ENABLED = False

# Tesseract가 읽을 언어
OCR_LANGUAGES = "kor+eng"

# 유튜브 자막을 찾을 언어 순서
TRANSCRIPT_LANGUAGES = ("ko", "en")

# 가공 서버가 켜질 때 다시 처리할 기록: queued·processing인 채로 이 분보다 오래된 것, 한 번에 이 개수까지
STALE_MINUTES = 2
STALE_LIMIT = 20
# AI(MCP)가 지운 기록을 보관하는 날 수. 지나면 켜질 때 기록 삭제 절차로 지운다 (2026-11-30 결정)
TRASH_DAYS = 30
# 한 번에 지우는 보관 기록 수
TRASH_LIMIT = 50

# Storage 버킷 이름 (apps/web의 RECORDS_BUCKET과 같다)
RECORDS_BUCKET = "records"


def worker_secret() -> str:
    return os.environ.get("WORKER_SECRET", "")


def store_kind() -> str:
    return os.environ.get("WORKER_STORE", "supabase")


# AI 회사와 키는 가공 서버의 모든 AI 일이 함께 쓰고, 모델만 일마다 따로 고른다.
#   AI_PROVIDER      openai, claude, gemini 중 하나
#   AI_API_KEY       그 회사의 키
#   VISION_MODEL     그림 설명에 쓸 모델
#   RECOMMEND_MODEL  그룹 추천에 쓸 모델 (recommend.py)
#   ANALYSIS_MODEL   AI 분석(AI 정리글)에 쓸 모델 (analysis.py)
# 일의 모델을 비워 두면 그 회사의 기본 모델을 쓴다
AI_DEFAULT_MODELS = {
    "openai": "gpt-6.2-astra",
    "claude": "claude-opus-5-5",
    "gemini": "gemini-3.8-flash",
}
AI_TASK_MODEL_ENV = {
    "vision": "VISION_MODEL",
    "recommend": "RECOMMEND_MODEL",
    "analysis": "ANALYSIS_MODEL",
}


def ai_provider() -> str:
    return os.environ.get("AI_PROVIDER") or "openai"


def ai_api_key() -> str:
    """비어 있으면 AI를 부르지 않는다 (그림도 글도 바깥으로 보내지 않는다)."""
    return os.environ.get("AI_API_KEY", "")


def ai_model(task: str) -> str:
    """task는 AI_TASK_MODEL_ENV의 키. 모르는 일이면 KeyError로 바로 알린다."""
    return os.environ.get(AI_TASK_MODEL_ENV[task]) or AI_DEFAULT_MODELS.get(
        ai_provider(), ""
    )


# 벡터 색인 (Qdrant). 컬렉션 하나에 요약본·원문 조각을 함께 두고 vector_kind로 나눈다 (docs/database.md Qdrant)
QDRANT_COLLECTION = "records"
# 임베딩 모델(OpenAI)과 차원. 웹(apps/web)의 EMBEDDING_MODEL과 같아야 한다. 바꾸면 벡터를 모두 다시 만든다
DEFAULT_EMBEDDING_MODEL = "text-embedding-3-small"
EMBEDDING_DIM = 1536
# 한 번에 임베딩 API로 보내는 조각 수
EMBEDDING_BATCH = 100


def qdrant_credentials() -> tuple[str, str]:
    """비어 있으면 Qdrant에 저장하지 않는다 (NullIndex)."""
    return os.environ.get("QDRANT_URL", ""), os.environ.get("QDRANT_API_KEY", "")


def embedding_model() -> str:
    return os.environ.get("EMBEDDING_MODEL") or DEFAULT_EMBEDDING_MODEL


def embedding_api_key() -> str:
    """임베딩은 AI_PROVIDER와 상관없이 OpenAI로 한다. 비우면 AI_PROVIDER가 openai일 때 AI_API_KEY를 쓴다."""
    key = os.environ.get("EMBEDDING_API_KEY", "")
    if key:
        return key
    return ai_api_key() if ai_provider() == "openai" else ""


def supabase_credentials() -> tuple[str, str]:
    # 웹(apps/web)의 .env를 그대로 붙여 써도 되게 Next.js용 이름도 받는다
    url = os.environ.get("SUPABASE_URL") or os.environ.get(
        "NEXT_PUBLIC_SUPABASE_URL", ""
    )
    key = os.environ.get("SUPABASE_SECRET_KEY", "")
    if not url or not key:
        raise RuntimeError(
            "SUPABASE_URL, SUPABASE_SECRET_KEY 환경변수가 필요합니다. "
            "Supabase 없이 띄우려면 WORKER_STORE=memory 로 실행하세요."
        )
    return url, key
