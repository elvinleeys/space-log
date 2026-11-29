-- 데스크톱 앱 로그인용 일회용 코드 (docs/spec/screens/02-login.md 데스크톱 흐름)
-- 웹이 로그인을 마친 사용자에게 코드를 발급해 127.0.0.1 콜백으로 보내고, 데스크톱은 코드 + PKCE 검증값으로 토큰을 받는다.
-- 코드 원문은 저장하지 않고 SHA-256 해시만 둔다. 토큰도 저장하지 않는다. 한 번 쓰면 지우고 60초 뒤 만료된다.
create table public.desktop_login_code (
  code_hash text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  code_challenge text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index desktop_login_code_expires_at_idx on public.desktop_login_code (expires_at);

-- 웹 서버의 비밀키 클라이언트만 읽고 쓴다. 로그인한 사용자·익명 사용자에게는 정책을 열지 않는다
alter table public.desktop_login_code enable row level security;
revoke all on table public.desktop_login_code from anon, authenticated;
-- 호스팅 프로젝트는 새 public 테이블에 기본 권한을 주지 않으므로(2026-04 Data API 변경) 비밀키 역할에 필요한 권한만 명시한다
grant select, insert, delete on table public.desktop_login_code to service_role;
