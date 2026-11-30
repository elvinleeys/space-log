-- 수집앱이 넘긴 영상 자막을 AI 분석·그룹 추천용으로 남겨 두는 곳 (docs/decisions.md 2026-11-30).
-- 배포된 가공 서버는 유튜브에서 자막을 다시 받을 수 없어, 벡터를 만들고 버리면 'AI 분석하기'가 항상 실패한다.
-- 용량을 아끼려고 다시 가져올 수 없는 글(수집앱이 넘긴 영상 자막)만, 분석이 읽는 길이(60,000자)까지만 넣는다.
-- 긴 글자 칸은 Postgres가 알아서 압축해 저장한다. 기록을 지우면 함께 지워진다.
create table public.record_source_text (
  record_id uuid primary key references public.information_record (record_id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

-- 가공 서버의 비밀키 클라이언트만 읽고 쓴다. 브라우저·수집앱(로그인한 사용자)에게는 정책을 열지 않는다
alter table public.record_source_text enable row level security;
revoke all on table public.record_source_text from anon, authenticated;
-- 호스팅 프로젝트는 새 public 테이블에 기본 권한을 주지 않으므로 필요한 권한만 명시한다 (다시 가공하면 덮어쓰므로 update 포함)
grant select, insert, update on table public.record_source_text to service_role;
