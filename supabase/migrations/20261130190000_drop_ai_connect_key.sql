-- AI 연결(MCP) 인증을 연결 키(x-api-key)에서 OAuth(Supabase Auth OAuth 2.1 서버)로 바꾼다.
-- 연결한 앱·토큰은 Supabase Auth가 관리하므로 키 테이블을 지운다 (docs/decisions.md 2026-11-30).
-- 같은 이전 migration(20261130180000_ai_connect)의 trashed_at·service_role 권한·기본 그룹 제약은 MCP 도구가 계속 쓴다
drop table if exists public.ai_connect_key;
