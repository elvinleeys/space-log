-- 그룹 색을 디자인 토큰 7가지 + '분류 안 된 기록' 전용 gray로 정한다 (docs/design/tokens.md 1절, docs/database.md)
-- 이전 이름 cyan은 sky가 됐고, 색 없이 만든 그룹(가입 때 만든 '분류 안 된 기록' 등)을 채운다

update public.record_group set color = 'sky' where color = 'cyan';
update public.record_group set color = 'gray' where is_default and (color is null or color not in ('blue', 'orange', 'purple', 'pink', 'green', 'red', 'sky', 'gray'));
update public.record_group set color = 'blue' where not is_default and (color is null or color not in ('blue', 'orange', 'purple', 'pink', 'green', 'red', 'sky'));

alter table public.record_group
  alter column color set not null,
  add constraint record_group_color_check
    check (color in ('blue', 'orange', 'purple', 'pink', 'green', 'red', 'sky', 'gray'));

-- 가입하면 만드는 '분류 안 된 기록'에 gray를 넣는다 (나머지는 20261127120000과 같음)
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
  insert into public.record_group (owner_id, name, color, is_default)
  values (new.id, '분류 안 된 기록', 'gray', true);
  return new;
end;
$$;
