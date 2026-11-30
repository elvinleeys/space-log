"""가짜 저장소. 테스트와, Supabase 없이 서버만 띄워 볼 때 쓴다."""

from dataclasses import replace
from datetime import UTC, datetime, timedelta

from .base import Group, Record, RecordFile


class MemoryStore:
    def __init__(self) -> None:
        self.records: dict[str, Record] = {}
        self.files: dict[str, list[RecordFile]] = {}
        self.blobs: dict[str, bytes] = {}
        self.errors: dict[str, str | None] = {}
        # 확인용: 기록마다 거쳐 간 status
        self.history: dict[str, list[str]] = {}
        # 사용자마다 그룹 목록, 기록마다 AI 추천 그룹
        self.groups: dict[str, list[Group]] = {}
        self.suggested: dict[str, str] = {}
        # 기록마다 남겨 둔 원문 (수집앱이 넘긴 영상 자막)
        self.source_texts: dict[str, str] = {}
        # 기록마다 저장된 AI 정리글과 분석 상태
        self.analyses: dict[str, dict] = {}
        self.analysis_status: dict[str, str] = {}
        # 기록마다 벡터를 만든 임베딩 모델
        self.embedding_models: dict[str, str] = {}
        # 기록을 넣은 시각 (DB의 created_at). 오래 멈춘 기록 찾기에 쓴다
        self.created_at: dict[str, datetime] = {}
        # AI(MCP)가 지운 시각 (DB의 trashed_at)
        self.trashed_at: dict[str, datetime] = {}

    def add(
        self,
        record: Record,
        files: list[tuple[RecordFile, bytes]] | None = None,
    ) -> None:
        self.records[record.record_id] = record
        self.created_at.setdefault(record.record_id, datetime.now(UTC))
        self.files[record.record_id] = [f for f, _ in files or []]
        for f, data in files or []:
            self.blobs[f.file_path] = data

    def get_record(self, record_id: str) -> Record | None:
        record = self.records.get(record_id)
        return replace(record) if record else None

    def list_files(self, record_id: str) -> list[RecordFile]:
        return sorted(self.files.get(record_id, []), key=lambda f: f.position)

    def set_status(
        self, record_id: str, status: str, error_message: str | None = None
    ) -> None:
        record = self.records.get(record_id)
        if record is None or record.status == "deleting":
            return
        record.status = status
        self.errors[record_id] = error_message
        self.history.setdefault(record_id, []).append(status)

    def download(self, file_path: str) -> bytes:
        return self.blobs[file_path]

    def delete_files(self, file_paths: list[str]) -> None:
        for path in file_paths:
            self.blobs.pop(path, None)

    def list_groups(self, owner_id: str) -> list[Group]:
        return list(self.groups.get(owner_id, []))

    def set_suggested_group(self, record_id: str, group_id: str) -> None:
        record = self.records.get(record_id)
        if record is None or record.status == "deleting":
            return
        self.suggested[record_id] = group_id

    def save_source_text(self, record_id: str, text: str) -> None:
        self.source_texts[record_id] = text

    def get_source_text(self, record_id: str) -> str | None:
        return self.source_texts.get(record_id)

    def save_analysis(
        self,
        record_id: str,
        one_line: str,
        key_points: list[str],
        context: str | None,
    ) -> None:
        record = self.records.get(record_id)
        if record is None or record.status == "deleting":
            return
        self.analyses[record_id] = {
            "summary": one_line,
            "summary_detail": {"one_line": one_line, "key_points": key_points},
            "analyzed_context": context,
        }
        self.analysis_status[record_id] = "done"

    def set_analysis_status(self, record_id: str, status: str) -> None:
        record = self.records.get(record_id)
        if record is None or record.status == "deleting":
            return
        self.analysis_status[record_id] = status

    def fail_analyzing(self, record_id: str | None = None) -> int:
        ids = [
            rid
            for rid, s in self.analysis_status.items()
            if s == "analyzing" and (record_id is None or rid == record_id)
        ]
        for rid in ids:
            self.analysis_status[rid] = "failed"
        return len(ids)

    def list_stale(self, older_than_minutes: int, limit: int) -> list[str]:
        cutoff = datetime.now(UTC) - timedelta(minutes=older_than_minutes)
        stale = [
            r.record_id
            for r in self.records.values()
            if r.status in ("queued", "processing")
            and self.created_at[r.record_id] < cutoff
        ]
        return sorted(stale, key=lambda rid: self.created_at[rid])[:limit]

    def list_trashed(self, older_than_days: int, limit: int) -> list[str]:
        cutoff = datetime.now(UTC) - timedelta(days=older_than_days)
        old = [rid for rid, at in self.trashed_at.items() if at < cutoff and rid in self.records]
        return sorted(old, key=lambda rid: self.trashed_at[rid])[:limit]

    def mark_deleting(self, record_id: str) -> None:
        record = self.records.get(record_id)
        if record is not None:
            record.status = "deleting"
            self.history.setdefault(record_id, []).append("deleting")

    def delete_record(self, record_id: str) -> None:
        self.records.pop(record_id, None)
        self.files.pop(record_id, None)
        self.trashed_at.pop(record_id, None)

    def set_embedding_model(self, record_id: str, model: str) -> None:
        record = self.records.get(record_id)
        if record is None or record.status == "deleting":
            return
        self.embedding_models[record_id] = model
