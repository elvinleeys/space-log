"""웹 서버(apps/web)와의 약속. 바꾸면 apps/web/src/shared/api/worker.ts도 같은 PR에서 고친다."""

from uuid import UUID

from pydantic import BaseModel


class ProcessRequest(BaseModel):
    record_id: UUID
    # 수집앱이 받아 보낸 영상 자막. 저장하지 않고 이번 가공에만 쓴다
    transcript: str | None = None


class ProcessAccepted(BaseModel):
    record_id: UUID
    accepted: bool = True


class AnalyzeRequest(BaseModel):
    record_id: UUID


class AnalyzeAccepted(BaseModel):
    record_id: UUID
    accepted: bool = True


class RecommendRequest(BaseModel):
    record_id: UUID


class RecommendResult(BaseModel):
    record_id: UUID
    # 추천한 기존 그룹. 없거나 고르지 못했으면 None
    group_id: str | None = None


class Health(BaseModel):
    ok: bool = True
