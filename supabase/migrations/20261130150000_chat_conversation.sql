-- 물어보기(챗봇) 대화 목록 (docs/spec/screens/08-chat.md, 2026-11-30 결정: 브라우저가 아니라 계정 데이터로 저장)
-- 대화 하나 = 질문·답 메시지 여러 개. 사용자를 지우면 함께 지운다. 웹 서버가 로그인한 사용자 세션(RLS)으로 읽고 쓴다
create table public.chat_conversation (
  conversation_id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_user (user_id) on delete cascade,
  -- 첫 질문 앞부분 (목록 제목)
  title text not null,
  created_at timestamptz not null default now(),
  -- 마지막 메시지 시각 (목록 정렬·'n분 전')
  updated_at timestamptz not null default now(),
  -- 메시지가 다른 사용자의 대화에 붙지 않게 (owner_id까지 묶어 참조)
  unique (conversation_id, owner_id)
);

create index chat_conversation_owner_updated_idx on public.chat_conversation (owner_id, updated_at desc);

create table public.chat_message (
  message_id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  owner_id uuid not null references public.app_user (user_id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  -- 답의 근거 기록 id 목록 (출처 카드). 질문은 빈 배열
  sources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (conversation_id, owner_id)
    references public.chat_conversation (conversation_id, owner_id) on delete cascade
);

create index chat_message_conversation_idx on public.chat_message (conversation_id, created_at);

-- ── 권한: 로그인한 사용자만, 자기 것만 ─────────────────
alter table public.chat_conversation enable row level security;
alter table public.chat_message enable row level security;

revoke all on public.chat_conversation, public.chat_message from anon;
grant select, insert, update, delete on public.chat_conversation, public.chat_message to authenticated;

create policy "chat_conversation: 본인 조회" on public.chat_conversation for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "chat_conversation: 본인 생성" on public.chat_conversation for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "chat_conversation: 본인 수정" on public.chat_conversation for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "chat_conversation: 본인 삭제" on public.chat_conversation for delete to authenticated
  using ((select auth.uid()) = owner_id);

create policy "chat_message: 본인 조회" on public.chat_message for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "chat_message: 본인 생성" on public.chat_message for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "chat_message: 본인 삭제" on public.chat_message for delete to authenticated
  using ((select auth.uid()) = owner_id);
