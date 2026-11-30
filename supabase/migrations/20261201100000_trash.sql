-- 휴지통 (2026-12-01 결정): 사용자가 지운 기록도 바로 지우지 않고 trashed_at을 남겨 30일 보관한다.
-- 누가 지웠는지(직접 / AI 앱 이름)와, 지운 뒤 원래 그룹이 없어졌는지를 남겨 휴지통 화면에 보여 준다.
-- 휴지통 기록은 지금처럼 select RLS(trashed_at is null)로 일반 화면·검색·챗봇에서 숨기고,
-- 휴지통 조회·되살리기·완전 삭제는 웹 서버가 비밀키로 owner_id를 걸어 다룬다 (apps/web/src/shared/api/trash.ts)

-- 'user'(직접 지움) 또는 AI 앱 이름(OAuth 클라이언트 이름, 예: Claude)
alter table public.information_record add column trashed_by text
  check (trashed_by is null or char_length(trashed_by) between 1 and 60);

-- 휴지통에 있는 동안 원래 그룹이 지워져 '분류 안 된 기록'으로 옮겨 둔 기록 (화면: '없어진 그룹')
alter table public.information_record add column trash_group_lost boolean not null default false;

-- 휴지통 화면에서 내 휴지통 기록을 지운 순서로 읽는다
create index information_record_owner_trashed_idx
  on public.information_record (owner_id, trashed_at desc) where trashed_at is not null;

-- 이미 AI(MCP)가 지운 기록은 지운 곳을 'AI'로 채운다
update public.information_record set trashed_by = 'AI' where trashed_at is not null and trashed_by is null;
