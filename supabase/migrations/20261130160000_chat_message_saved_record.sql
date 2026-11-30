-- 챗봇 '기록으로 저장' (docs/spec/screens/08-chat.md 2단계): 답을 저장해 만든 chat 기록을 메시지에 남겨
-- 대화를 다시 열어도 '기록으로 저장됨'이 보이게 한다. 기록을 지우면(저장 취소·기록 상세 지우기) 이 칸만 비운다
alter table public.chat_message
  add column saved_record_id uuid,
  -- 다른 사용자의 기록을 가리키지 못하게 owner_id까지 묶어 참조. 지워지면 saved_record_id만 null (owner_id는 그대로)
  add constraint chat_message_saved_record_fkey foreign key (saved_record_id, owner_id)
    references public.information_record (record_id, owner_id) on delete set null (saved_record_id);

-- 1단계에는 메시지 수정 정책이 없었다. 저장·취소 때 saved_record_id만 바꿀 수 있게 열 단위로만 허용한다
revoke update on public.chat_message from authenticated;
grant update (saved_record_id) on public.chat_message to authenticated;
create policy "chat_message: 본인 수정" on public.chat_message for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
