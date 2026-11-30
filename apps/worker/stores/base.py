"""기록과 파일을 읽고 쓰는 곳의 약속. 가공 순서(pipeline)는 이 인터페이스만 안다."""

from dataclasses import dataclass
from typing import Protocol


@dataclass
class Record:
    record_id: str
    owner_id: str
    group_id: str
    record_type: str
    status: str
    title: str | None = None
    information_content: str | None = None
    source_url: str | None = None
    original_context: str | None = None


@dataclass
class RecordFile:
    file_id: str
    position: int
    original_name: str
    file_path: str
    file_type: str


@dataclass
class Group:
    group_id: str
    name: str
    # '분류 안 된 기록'이면 참
    is_default: bool = False


class RecordStore(Protocol):
    def get_record(self, record_id: str) -> Record | None: ...

    def list_files(self, record_id: str) -> list[RecordFile]:
        """넣은 순서(position)대로 돌려준다."""
        ...

    def set_status(
        self, record_id: str, status: str, error_message: str | None = None
    ) -> None:
        """deleting인 기록은 바꾸지 않는다 (가공 중에 지운 기록을 되살리지 않게)."""
        ...

    def download(self, file_path: str) -> bytes: ...

    def delete_files(self, file_paths: list[str]) -> None: ...

    def list_groups(self, owner_id: str) -> list[Group]:
        """그 사용자의 그룹 전부 ('분류 안 된 기록' 포함)."""
        ...

    def save_source_text(self, record_id: str, text: str) -> None:
        """다시 가져올 수 없는 원문(수집앱이 넘긴 영상 자막)을 분석용으로 남긴다. 이미 있으면 덮어쓴다."""
        ...

    def get_source_text(self, record_id: str) -> str | None: ...

    def set_suggested_group(self, record_id: str, group_id: str) -> None:
        """AI가 추천한 그룹을 남긴다. 기록의 그룹(group_id)은 바꾸지 않는다."""
        ...

    def save_analysis(
        self,
        record_id: str,
        one_line: str,
        key_points: list[str],
        context: str | None,
    ) -> None:
        """AI 정리글을 저장하고 analysis_status를 done으로 바꾼다. deleting인 기록은 바꾸지 않는다.

        summary(핵심 1줄), summary_detail, analyzed_at(지금), analyzed_context(분석 때 메모)를 쓰고
        analysis_moved_at을 비운다.
        """
        ...

    def set_analysis_status(self, record_id: str, status: str) -> None:
        """deleting인 기록은 바꾸지 않는다."""
        ...

    def fail_analyzing(self, record_id: str | None = None) -> int:
        """analysis_status가 analyzing인 기록을 failed로 바꾼다 (record_id를 주면 그 기록만). 바꾼 개수.

        분석은 이 서버 안에서만 돌므로, 켜질 때 analyzing인 기록은 하던 분석이 끊긴 것이다.
        '다시 시도'가 나오게 해 화면이 '분석 중'에 멈추지 않게 한다
        """
        ...

    def list_stale(self, older_than_minutes: int, limit: int) -> list[str]:
        """queued·processing인 채로 older_than_minutes분보다 오래된 기록 id. 오래된 것부터 limit개까지.

        가공 요청을 놓쳤거나(서버가 잠든 사이 등) 처리 중에 서버가 꺼진 기록을 다시 처리할 때 쓴다.
        """
        ...

    def list_trashed(self, older_than_days: int, limit: int) -> list[str]:
        """AI(MCP)가 지운 지 older_than_days일이 지난 기록 id (trashed_at이 오래된 것부터 limit개)."""
        ...

    def mark_deleting(self, record_id: str) -> None:
        """기록 삭제 절차 1단계: status를 deleting으로 (이때부터 가공·분석이 멈춘다)."""
        ...

    def delete_record(self, record_id: str) -> None:
        """기록 삭제 절차 마지막 단계: DB에서 지운다 (record_file 등은 CASCADE)."""
        ...

    def set_embedding_model(self, record_id: str, model: str) -> None:
        """벡터를 만든 임베딩 모델을 남긴다 (Qdrant 재생성 때 확인). deleting인 기록은 바꾸지 않는다."""
        ...
