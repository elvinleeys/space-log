-- AI 연결(MCP, F10): 연결 키, AI가 지운 기록 30일 보관, '분류 안 된 기록'은 챗봇이 읽지 않을 그룹으로 고를 수 없음
-- (docs/decisions.md 2026-11-30, docs/spec/screens/11-settings.md)

-- ── 연결 키 ─────────────────────────────────────────────
-- 키 원문은 만들 때 한 번만 보여 주고 저장하지 않는다 (sha256 해시만). 행을 지우면(폐기) 그 키로 바로 연결할 수 없다
create table public.ai_connect_key (
  key_id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_user (user_id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  -- MCP로 마지막에 쓴 시각. 한 번도 안 썼으면 null (화면 '사용 전')
  last_used_at timestamptz
);
create index ai_connect_key_owner_idx on public.ai_connect_key (owner_id, created_at desc);

alter table public.ai_connect_key enable row level security;
revoke all on public.ai_connect_key from anon;
-- 화면은 목록·만들기·폐기만 (해시 칸은 읽지 않지만 행 단위 RLS라 열 권한으로 막지 않는다)
grant select, insert, delete on public.ai_connect_key to authenticated;
create policy "ai_connect_key: 본인 조회" on public.ai_connect_key for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "ai_connect_key: 본인 생성" on public.ai_connect_key for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "ai_connect_key: 본인 삭제" on public.ai_connect_key for delete to authenticated
  using ((select auth.uid()) = owner_id);
-- MCP 서버(웹 서버의 비밀키)는 해시로 키를 찾고 마지막 사용 시각만 바꾼다
grant select, update (last_used_at) on public.ai_connect_key to service_role;

-- ── AI가 지운 기록 (30일 보관) ───────────────────────────
-- AI(MCP)가 지운 기록은 바로 지우지 않고 trashed_at을 남긴다. 사용자 화면·검색·챗봇에서는 RLS로 숨기고,
-- 30일이 지나면 가공 서버가 기록 삭제 절차(Qdrant → Storage → DB)로 지운다
alter table public.information_record add column trashed_at timestamptz;
create index information_record_trashed_idx on public.information_record (trashed_at) where trashed_at is not null;

drop policy "information_record: 본인 조회" on public.information_record;
create policy "information_record: 본인 조회" on public.information_record for select to authenticated
  using ((select auth.uid()) = owner_id and trashed_at is null);

-- MCP 서버는 로그인 세션이 없어 비밀키로 동작한다: 기록 저장(insert)과 30일 지난 기록 지우기(delete).
-- 모든 MCP 조회는 apps/web/src/shared/api/mcp에서 owner_id를 반드시 건다
grant insert, delete on public.information_record to service_role;
grant delete on public.record_file to service_role;

-- ── '분류 안 된 기록'은 끌 수 없음 ─────────────────────────
update public.record_group set ai_search_excluded = false where is_default and ai_search_excluded;
alter table public.record_group
  add constraint record_group_default_not_excluded check (not (is_default and ai_search_excluded));
