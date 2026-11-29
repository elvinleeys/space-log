# F1. 로그인 (이메일, Google)
담당: 웹 + 데스크톱 · 요구사항: R1

- **입력**: 이메일과 비밀번호, 또는 Google 계정
- **처리**: Supabase 인증으로 사용자를 확인한다. 이메일 가입·로그인과 Google 가입·로그인을 모두 받는다. 이메일 가입은 인증 메일 없이 바로 로그인된다 (Supabase Confirm email 끔). 비밀번호를 잊으면 재설정 메일(10분 유효)을 보낸다. 처음 로그인한 사용자면 사용자와 기본 그룹 '분류 안 된 기록'을 만든다. Google 계정이면 이름·프로필 사진·이메일을, 이메일 계정이면 가입 때 쓴 닉네임(2~12자)과 이메일을 app_user 테이블에 복사한다. 인증 정보가 바뀌면 프로필 사진과 이메일만 다시 복사하고, 표시 이름은 사용자가 바꿀 수 있으므로 덮어쓰지 않는다. 이메일 계정은 'Google 연동'으로 Google 계정을 연결할 수 있다 (Supabase 계정 연결). Google로 로그인한 계정에는 연동이 없다. 같은 이메일은 Supabase 기본 동작대로 묶는다. 로그인 세션은 웹 쿠키(proxy.ts가 매 요청 갱신)로 유지하고, 로그인하지 않은 채 화면에 오면 '/login?next=원래 경로'로 보내 로그인 뒤 돌아간다. 데스크톱 앱은 로컬 주소로 돌려받기(loopback)와 PKCE로 토큰을 받는다 (웹 API: /auth/desktop/complete, /api/auth/desktop/token, /api/auth/desktop/refresh, screens/02-login.md)
- **출력**: 데스크톱 앱과 웹에서 같이 쓰는 로그인 상태
- **예외**: 로그인 실패, 이미 가입된 이메일, 만료된 재설정 링크, 로그인 만료 안내는 screens/02-login.md. [확인 필요: 데스크톱 앱에서 브라우저 로그인을 끝내지 않고 닫았을 때 임시 서버 처리] 새 비밀번호 화면은 '/reset-password' (시안 없음). Google 로그인은 supabase/config.jsonc의 google을 켜고 키를 넣어야 동작한다 (지금은 꺼짐 → 누르면 로그인 실패 안내)

화면: screens/02-login.md, screens/11-settings.md
