-- 그룹 모양(Space 행성 그림)을 저장한다: basic·ring·nebula·earth·probe (화면정의서 3절, docs/database.md)
-- '분류 안 된 기록'은 성운(nebula). 모양 고르기 화면은 그룹 편집(B7)에서 만든다

alter table public.record_group
  add column shape text not null default 'basic'
    constraint record_group_shape_check check (shape in ('basic', 'ring', 'nebula', 'earth', 'probe'));

update public.record_group set shape = 'nebula' where is_default;

-- 가입하면 만드는 '분류 안 된 기록'에 nebula를 넣는다 (나머지는 20261130100000과 같음)
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.app_user (user_id, display_name, avatar_url, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name'),
    coalesce(new.raw_user_meta_data ->> 'picture', new.raw_user_meta_data ->> 'avatar_url'),
    new.email
  );
  insert into public.record_group (owner_id, name, color, shape, is_default)
  values (new.id, '분류 안 된 기록', 'gray', 'nebula', true);
  return new;
end;
$$;
