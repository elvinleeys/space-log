-- 가공 서버(apps/worker)가 비밀키(service_role)로 기록을 읽고 가공 결과를 쓸 수 있게 권한을 준다.
-- 호스팅 프로젝트는 새 public 테이블에 기본 권한을 주지 않아(2026-04 Data API 변경) 가공 서버가
-- 'permission denied for table information_record'로 막혔다. desktop_login_code와 같은 방식으로 필요한 권한만 명시한다.
-- service_role은 RLS를 건너뛰므로 정책은 추가하지 않는다. 가공 서버가 쓰지 않는 insert·delete는 주지 않는다.

-- 기록 읽기, 처리 상태·추천 그룹·AI 분석 결과 쓰기
grant select, update on table public.information_record to service_role;
-- 기록의 파일 목록 읽기
grant select on table public.record_file to service_role;
-- 그룹 추천 후보 읽기
grant select on table public.record_group to service_role;
