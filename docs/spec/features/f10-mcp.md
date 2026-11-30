# F10. MCP 찾기·저장
담당: 웹 · 요구사항: R7

- **입력**: 연결된 AI의 요청 (찾을 질문, 저장할 내용)
- **처리**: 찾기는 F9, 저장은 F2·F3와 같은 방식으로 처리한다
- **출력**: 답변과 근거 기록, 또는 저장된 정보 기록
- **서버·인증 (2026-11-30 OAuth로 변경)**: 웹(Next.js) `/api/mcp`, 상태 없는 Streamable HTTP(공식 MCP SDK). 인증은 OAuth: 토큰 발급·갱신·폐기는 Supabase Auth의 OAuth 2.1 서버(동적 클라이언트 등록 켬), 웹은 동의 화면 `/oauth/consent`와 토큰 확인만 맡는다. 토큰이 없거나 만료·폐기됐으면 401 + `WWW-Authenticate: Bearer resource_metadata="{웹}/.well-known/oauth-protected-resource/api/mcp"`, 보호 자원 정보의 authorization_servers는 `{Supabase 주소}/auth/v1`. 토큰(`Authorization: Bearer`)의 사용자로 owner_id를 건다
- **연결 흐름**: Claude에 서버 주소만 넣고 [연결] → Supabase가 Claude를 등록하고 동의 화면으로 보냄 → (로그인 전이면 로그인 후 돌아옴) → [허용] → Claude가 토큰을 받는다. 이미 허용한 앱은 동의 화면 없이 바로 돌아간다. 동의 화면은 Supabase Site URL 도메인에서 열린다
- **도구**: search_records(챗봇과 같은 의미 검색 + 제목·메모·본문 글자 검색), get_record, list_groups, save_record(글 또는 링크, 그룹 이름 → 없으면 '분류 안 된 기록', collected_from mcp, 바로 가공 요청), update_record(제목·메모·그룹 이름), delete_record(30일 보관 후 삭제)
- **예외**: 'AI 활용 꺼짐' 그룹의 기록은 찾기에서 빠지고 보기·저장·수정·삭제를 거절한다. 지운 기록·지우는 중인 기록은 없는 것처럼 다룬다

화면: screens/11-settings.md
