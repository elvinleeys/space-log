## 2026-11-28

### 오늘 한 일
- 디자인 싱크 반영: 'AI 분석하기' 버튼 방식(저장 시 글자 추출·색인만 자동, AI 정리글은 버튼·챗봇 요청 때만), 기록 상세 AI 분석 영역(다시 분석·메모에 옮기기·지우기), 챗봇 분석 요청·기록으로 저장(chat)·AI 추천·FAQ 명세와 분석 상태 칸 migration PR 생성 (#48)
- develop 최신 pull, 루트 npm install(package-lock.json 차이는 되돌림), apps/worker/.venv에 requirements 설치 (pytest 58 통과·1 실패·2 건너뜀)
- 화면 명세(screens 03·04·06·08·09·10·11, spec/README, tasks/dev-b-web)를 화면정의서 v1(시안 v2) 기준으로 정리, AI 추천(버튼 누르면 업로드·가공 후 파일 내용 + 메모로 기존 그룹 추천)·AI 정리글(한 줄 요약 + 핵심 3개)·다시 분석 조건 반영 (#70, 머지됨)
- 남은 확인 필요 6개 결정 반영: 함께 볼 만한 기록(벡터 유사도 0.8 상위 3), 휴지통 없음(삭제 → n개 지우기), 직접 지정 기간(시작일–종료일), 챗봇 AI 추천(FAQ 질문), 로그인(이메일 + Google, 이메일 계정만 Google 연동), 그룹 합치기 (#75)
- 시안 v3 기준 문서 29개 반영: AI 추천 기록 상세로 이동, 다시 분석 10자, AI 활용 꺼짐, 챗봇 새 창·묶음 분석 보고서, v3 로그인 페이지·닉네임, 공통 상태 (#86)
- 웹 공통 디자인 토큰(globals.css)과 Pretendard 나눠 받기 글꼴, 반응형 기준(760/1100px)·iPhone 노치 여백 적용 (#85)
- PR #94(시안 단일화·기록 넣기 2단계 흐름) 리뷰 충돌 정리: 저장 창(웹 기록 넣기·데스크톱) AI 추천을 2순위 개발 계획으로 문서화, #94와 시험 병합 충돌 0 확인 후 둘 다 머지 (#96)
- handoff 문서 관리 hook: 최근 날짜 3개만 본문 유지(나머지 archive), 오늘 섹션 '실패한 접근' 필수, 에러 줄은 실제 메시지·파일:줄 필수 (#98, 머지됨)

### 막힌 곳
- PR #48 머지 대기 → docs·CLAUDE.md·packages/shared·migrations 변경이라 팀 합의와 데스크톱 담당 확인 필요 → 해결: 머지됨 (#48)
- PRD 5번 '저장하면 요약'과 버튼 방식이 다름 → PRD 작성자 확인 필요 (docs/open-questions.md)
- 데스크톱 말풍선 '받았어요! 정리하고 있어요'(screens/01)가 버튼 방식과 안 맞음 → 데스크톱 담당 문구 조정 필요
- 가공 후 그룹 추천 처리 위치(가공 서버/웹 서버), 분석 결과 기다리는 방식, 챗봇 FAQ 문구·AI 추천 결과 위치 미정 → 팀 결정 필요 → 해결: 그룹 추천은 가공 서버, 챗봇 AI 추천 결과는 대화창 목록 + 빠른 분류 카드에서 수락으로 정함 (#70, #75). 분석 결과 기다리는 방식·FAQ 문구는 남음
- worker pytest `test_엑셀에서_저장한_cp949_csv도_읽는다` 실패 → Windows git이 tests/fixtures/sample_cp949.csv 줄바꿈을 CRLF로 바꾼 것으로 추정, .gitattributes 고정 또는 테스트 수정 필요 (원인 미확인, apps/worker/tests/test_processors.py:21)
- packages/shared `canReanalyze`가 '메모에 옮기기' 뒤에도 '다시 분석'을 켬 → 화면정의서 F-14 기준 코드 수정 필요 (screens/07 확인 필요에 기록)
- 로그인 방식 변경(이메일 + Google 연동)으로 인증 메일 확인 여부, 비밀번호 찾기, 로그인 페이지 시안, 이메일 가입자 표시 이름 미정 → 팀 결정·시안 필요 (docs/open-questions.md) → 해결: 시안 v3 로그인 페이지와 결정(인증 메일 없음, 가입 때 닉네임 2~12자)으로 정함 (#86)
- v3 반영으로 새로 생긴 미결: 자동 가공 전 AI 추천을 눌렀을 때, AI 활용 꺼짐 그룹 거절 오류 코드, 새 비밀번호 설정 화면(v3에 없음), 연결 끊김 띠의 오프라인 보관 약속 → 팀 결정 필요 (docs/open-questions.md, #86, 오류 코드 자리 `[확인 필요: 오류 코드]` apps/web/CLAUDE.md:28)
- 저장 창 추천(2순위) 미결: '넣기' 전 기록을 숨기는 방법(칸 추가 시 migration), 추천 결과를 창에 전달하는 방식, 보던 그룹이 AI 활용 꺼짐일 때 추천 여부 → 구현 전 결정 필요 (docs/spec/screens/05-add-record.md, #96)

### 실패한 접근
- next/font/local로 Pretendard 전체 파일 로드 → 2,009KB 파일을 매 페이지 미리 받고 `../../../../node_modules/...` 경로가 끌어올리기(hoist)에 의존 (apps/web/src/app/layout.tsx) → 나눠 받기 CSS로 교체 (#85)
- `npm run lint`를 하위 에이전트 작업 폴더가 있는 채로 실행 → 실패 `No tsconfigRootDir was set, and multiple candidate TSConfigRootDirs are present` (eslint.config.mjs가 .claude/worktrees까지 검사) → `--ignore-pattern ".claude/worktrees/**"`로 돌림
- PowerShell에서 JSON을 파이프로 hook에 넘겨 시험 → 실패 `SyntaxError: Unexpected end of JSON input` (.claude/hooks/handoff-check.mjs 표준 입력이 BOM만 받음) → Bash 도구로 다시 시험
- `gh pr create --body`에 큰따옴표가 든 본문을 바로 넘김 → 실패 `unknown arguments ... please quote all values that have spaces` (PowerShell 인자 분리, pr-body-add-record.md 내용) → `--body-file`로 넘김
- suggested_group_id 유지 여부 → 사용자 결정 대기 (AI 추천을 쓰므로 유지 권장)

### 다음 할 일
- AI 분석 API 구현: POST·DELETE /api/records/{id}/analysis, 메모 자동 저장 PATCH /api/records/{id} (명세: f04·f07, apps/web/CLAUDE.md)
- 업로드 완료 알림 API (dev-b-web.md B3 남은 항목)
- 팀원 안내: PR #48 머지 후 npx supabase migration up
- PR #75 머지 확인 (docs/screen-definition·PRD 등 다른 담당자 영역 수정 포함이라 팀 공유)
- 이슈 #65(단순 pull로 자동 생성된 이슈) 닫기
- `canReanalyze` 수정: '메모에 옮기기' 때 analyzed_context도 갱신하는 방식 등 + Vitest 추가
- AI 추천 버튼 흐름 API 설계: 저장 전 기록 생성·업로드 → 가공 서버 추천 결과를 저장 창에 돌려주는 방식 (f03, dev-b-web.md B5)
- PR #85(디자인 토큰)·#86(시안 v3 문서) 머지 확인. #86은 데스크톱·화면정의서·design.md 담당자 영역 수정 포함이라 팀 공유
- `canReanalyze`와 웹 API 409 판단을 '새로 쓴 글자 10자 이상(메모에 옮기기 글 제외)' 규칙으로 수정 + Vitest (위 '메모에 옮기기' 항목을 대체)
- 기록 상세 AI 추천 API 설계: 자동 가공에서 뽑은 글자 + 메모로 기존 그룹 추천 (위 '저장 창 AI 추천' 흐름은 v3 결정으로 폐기, f03·dev-b-web.md B5)
- 실제 iPhone·안드로이드에서 토큰·글꼴 확인 (dev 서버, pb-safe·min-h-dvh)
- 팀원에게 handoff 새 양식('실패한 접근', 에러 줄 규칙, 최근 3개·archive) 공유 (#98 머지됨)

## 2026-11-29

### 오늘 한 일
- 웹 FSD 구조·규칙(views 층, shared/api, ESLint any·style·import 방향, .claude/rules/web-fsd.md, /fsd-slice 스킬)과 apps/web/PRD.md (#103, #104)
- 로그인·회원가입·Google 로그인·로그아웃·비밀번호 재설정 화면과 서버 액션, proxy.ts 세션 갱신, 시안과 같은 간격·크기 (#106, 머지 대기)
- 데스크톱 로그인 웹 API(/auth/desktop/complete, /api/auth/desktop/token·refresh)와 migration desktop_login_code (#106)
- 호스팅 Supabase(space-log) 연결: supabase link, migration 4개 db push --remote, 호스팅 기준 가입·로그인·데스크톱 흐름 확인 후 시험 계정 삭제
- 업로드 완료 알림 API POST /api/records/{id}/uploaded, 공통 오류 코드 RECORD_NOT_FOUND·UPLOAD_INCOMPLETE, 루트 Vitest에 웹 '@' 별칭 (#119)
- 데스크톱 로그인 연동을 데스크톱 담당에게서 넘겨받음, 설치본 웹 주소를 빌드 때 넣는 MAIN_VITE_WEB_URL (#120), apps/desktop/.env.example (#125, 머지 대기)
- Vercel 웹 빌드 실패 수정: apps/web devDependencies에 typescript·vitest 추가 (#123), main 배포 성공 https://web-ten-delta-98.vercel.app
- 배포 웹 + 데스크톱 개발 실행으로 임시 시험 계정 로그인 성공, PDF 저장이 queued까지 가는 것 확인 후 PDF 기록 삭제 (시험 계정 spacelog-test-20261129@example.com은 남김, 비밀번호는 문서에 안 씀)
- 웹 홈 List와 공통 틀: 목록 창·검색·기간 바(직접 지정 달력)·기록 표·빈 상태, 체크·두 번 눌러 지우기·그룹 이동('새 그룹 N'), 1100px 미만 모바일 형식 (#132 머지, 이슈 #129)
- apps/web/PRD.md 기능 표에 진행 칸, docs/tasks/dev-b-web.md B3 완료·B16·B17·B19 진행 기록 (#132)
- Qdrant 벡터 색인 연결: 가공 서버 OpenAI 임베딩·Qdrant 저장(컬렉션 records 자동 생성), 웹 삭제·그룹 이동 때 Qdrant 동기화, 실제 Qdrant Cloud로 저장·이동·삭제 확인 (#137 머지, 이슈 #136)
- /prompt 기록에서 비밀값이 든 prompt 빼기: .claude/skills/prompt/secrets.mjs, 노출된 WORKER_SECRET은 사용자가 교체 (#141 머지, 이슈 #140)
- 배포본 기록이 queued에 멈추는 문제 수정: 웹 가공 요청 after()·60초·거절 로그, 가공 서버 시작 시 멈춘 기록 다시 처리 (#143 머지 후 main 반영 #144·#145, 이슈 #142)

### 막힌 곳
- 호스팅에서 비밀키(service_role)로 app_user·record_group·information_record·record_file을 읽으면 `403` (REST /rest/v1/app_user, apps/worker/stores/supabase.py가 비밀키로 기록 상태를 바꿈) → 2026-04 Data API 변경으로 새 테이블 기본 권한 없음, service_role 권한 migration 필요 → 해결: 20261129130000_worker_service_role_grants(#111)를 호스팅에 db push (app_user는 쓰는 곳이 없어 권한 안 줌)
- 데스크톱 앱이 아직 가짜 웹 로그인 사용 (apps/desktop/src/main/auth/fake-web.ts) → 데스크톱 담당이 loginPageUrl·exchangeCode 두 함수를 웹 /login·/api/auth/desktop/token으로 바꿔야 연결 (docs/tasks/dev-a-desktop.md A2) → 해결: 데스크톱 담당이 #108로 연결, 배포 웹으로 실제 로그인 확인
- 호스팅에서 비밀번호 재설정 메일과 Google 계정 로그인은 직접 확인하지 않음 → 무료 플랜 기본 메일 발송 제한이 있어 SMTP 연결 결정 필요
- 배포 웹에서 기록이 queued에서 더 진행하지 않음 (가공 서버 미배포, Vercel에 WORKER_URL·WORKER_SECRET 없음, apps/web/src/shared/api/worker.ts가 값이 없으면 요청을 건너뜀) → 가공 서버 배포 주소 필요
- macOS 설치본(키체인 복호화, 공증 없는 dmg 첫 실행) 미확인 → 맥 사용자 확인 필요 (docs/tasks/dev-a-desktop.md A2)
- 기록 삭제·그룹 이동 때 Qdrant 벡터 삭제·group_id 갱신을 못 함 (apps/web/src/features/delete-records/api/deleteRecords.ts, move-records/api/moveRecords.ts에 주석만, 가공 서버 색인이 apps/worker/index/null.py 빈 구현) → Qdrant 색인 구현과 웹 서버 Qdrant 연결 필요 → 해결: apps/worker/index/qdrant.py와 apps/web/src/shared/api/qdrant.ts (#137)
- 로컬 설정이 덜 채워짐: apps/web/.env.local에 QDRANT_URL·QDRANT_API_KEY 없음, apps/worker/.env의 WORKER_SECRET 비어 있음, 웹 WORKER_URL은 Render(이번 코드 전 버전) → 사용자 설정 필요
- 배포본에 Qdrant가 없음 → main 반영 후 Render에 QDRANT_URL·QDRANT_API_KEY·EMBEDDING_API_KEY, Vercel에 QDRANT_URL·QDRANT_API_KEY 넣고 재배포 필요
- 배포본에서 기록이 queued에 멈추고 Render 로그에 `POST /process`가 없음 (apps/web/src/shared/api/worker.ts가 fetch를 기다리지 않아 Vercel이 응답 뒤 끊음, timeout 5초) → 해결: after()·60초·재처리 (#143). 배포 후 실제 확인은 아직
- 호스팅 DB에 queued·processing으로 2분 넘게 멈춘 기록 6개 (list_stale 읽기 전용 확인) → Vercel·Render 재배포 후 가공 서버가 켜지면 처리되는지 확인 필요
- 그룹 색 저장 형식 미정 (docs/database.md color [확인 필요: 지정 방식], 새 그룹은 6색 돌려쓰기 apps/web/src/features/move-records/lib/newGroup.ts) → 새 그룹 만들기(B7) 때 결정 필요
- 명세 "기간이 '오늘'이면 목록 안 날짜 줄을 숨긴다"가 시안(오늘에도 넣은 날 칸 표시)과 달라 시안을 따름 (docs/spec/screens/06-record-list.md) → 뜻 확인 필요

### 실패한 접근
- package-lock.json의 "peer": true 삭제만 되돌리려고 `git diff -U0` 조각을 거꾸로 적용 → 다른 위치에 peer 줄이 잘못 들어감 (package-lock.json) → HEAD로 되돌린 뒤 lucide-react 두 부분만 직접 넣음
- PowerShell에서 문자열 바꾸기 함수 이름을 R로 지음 → 오류 `A positional parameter cannot be found that accepts argument` (Invoke-History 별칭과 충돌, supabase/config.jsonc 수정 중) → 함수 이름을 Set-CfgText로 바꿈
- 재설정 링크 콜백에서 request.nextUrl.origin으로 리다이렉트 → dev 서버에서 localhost로 바뀌어 세션 쿠키가 안 따라가 `/login?reason=link-expired`로 감 (apps/web/src/app/auth/callback/route.ts) → Host 헤더 기준 requestOrigin으로 교체
- Google 버튼 글꼴을 @theme 안의 `--font-google: var(--font-roboto)`로 지정 → :root에서 값이 비어 Roboto 미적용 (apps/web/src/app/globals.css) → `@theme inline`으로 옮김
- Claude Code의 `!` 명령으로 `npx supabase login` → 오류 `LoginMissingTokenError` (터미널 입력 없는 환경, supabase/config.jsonc 프로젝트 연결 단계) → 별도 터미널 창에서 로그인
- Claude Code에서 `npx supabase db push --remote --yes` → `Permission for this action was denied by the Claude Code auto mode classifier` (운영 DB, supabase/migrations/20261129130000_worker_service_role_grants.sql) → 사용자가 직접 실행
- 설치본 웹 주소를 apps/desktop/.env.production으로 커밋 → `보안: apps/desktop/.env.production 파일이 GitHub에 올라갈 수 있어 명령을 차단했습니다` (.claude/hooks/block-env.mjs) → .env.example에 변수만 두고 .env.production은 빌드하는 사람이 만듦 (#125)
- PowerShell에서 `npm run dev -w apps/desktop` → `npm.ps1 파일을 로드할 수 없습니다` (실행 정책) → `npm.cmd` 사용 또는 `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`
- 데스크톱 개발 실행 → `Error: Electron uninstall` (node_modules/electron-vite getElectronPath, node_modules/electron에 dist·path.txt 없음) → `node node_modules/electron/install.js`로 실행 파일 내려받음
- 배포 웹 데스크톱 로그인 → 브라우저 로그인 뒤에도 앱이 대기, /api/auth/desktop/token `HTTP 500` (Vercel에 SUPABASE_SECRET_KEY 없음, apps/web/src/shared/api/supabase/server.ts createAdminClient) → Vercel 환경변수 추가 후 Redeploy
- 서버 조회 함수를 entities/group index에서 같이 내보냄 → 클라이언트 목록 창이 GroupDot을 가져올 때 server-only가 딸려 옴 (apps/web/src/entities/group/index.ts) → 조회는 views/home/api로 옮기고 entities는 타입·UI만
- 직접 지정 날짜 칸을 브라우저 기본 date input(showPicker)으로 만듦 → 시안 달력과 모양이 달라 사용자 지적 (apps/web/src/features/select-period/ui/PeriodBar.tsx) → 시안 달력 팝업 DateField로 교체
- 달력 팝업 바깥 클릭을 fixed 덮개로 처리 → 기간 바의 backdrop-filter 때문에 덮개가 바 안에만 깔림 (apps/web/src/features/select-period/ui/DateField.tsx) → document pointerdown으로 바꿈
- 모바일 카드 안 스크롤을 min-h-0로 만든 뒤 → 제목 줄(min-h-[42px])이 눌려 카드와 겹침 (apps/web/src/widgets/record-list/ui/RecordList.tsx) → 제목 줄에 flex-none
- 사용자 요청 없이 참고 스크린샷 삭제 시도 → `Permission for this action was denied by the Claude Code auto mode classifier` (프로젝트 루트 스크린샷 png) → 사용자 확인 후 삭제
- `npm install -w apps/web @qdrant/js-client-rest`로 lockfile 갱신 → 새 패키지와 무관한 `"peer": true` 줄 29개가 바뀜 (package-lock.json) → HEAD lockfile에 새 항목 3개와 apps/web 의존성만 합침
- 테스트 변수를 `let qdrantError`로 추가 → 첫 수정 직후 포맷 hook이 `const`로 바꿔 `error TS2588: Cannot assign to 'qdrantError' because it is a constant` (apps/web/src/features/delete-records/api/deleteRecords.test.ts:57) → let으로 되돌림
- Bash에서 `python - <<'PY' … || node -e` 로 문서 수정 → Windows python 실행 파일이 표준 입력을 기다리며 120초 멈춤 (apps/worker/CLAUDE.md 수정 중) → Edit 도구로 수정
- sed `/a\` 로 `export const maxDuration = 90` 추가 → 줄바꿈이 빠져 주석 줄 끝에 붙음 (apps/web/src/app/api/records/route.ts:26, [id]/uploaded/route.ts:16) → Edit로 줄을 나눔
- 비밀값이 든 prompt를 지워 달라는 요청에 세션 파일 직접 수정을 선택지로 냄 → 지금 쓰는 세션 기록이라 위험, 사용자가 문서 기록에서 빼기를 고름 (.claude/skills/prompt/record.mjs) → 저장 전에 거르는 secrets.mjs

### 다음 할 일
- service_role 권한 migration 추가 후 db push --remote (가공 서버가 호스팅에서 기록 상태를 바꿀 수 있게)
- PR #106 머지 확인, 데스크톱 담당에게 fake-web.ts 두 함수 교체 안내
- 호스팅 Supabase에 SMTP 연결 여부 결정 후 재설정 메일·Google 로그인 실제 확인
- Storage 파일 보여 주는 방식 결정 (비공개 버킷 + 서버가 짧은 서명 주소 발급 권장)
- 다음 화면: 홈 List와 공통 틀 (docs/tasks/dev-b-web.md B16)
- PR #125(.env.example) 머지 확인 후 이슈 #118 닫기
- 가공 서버 배포 → Vercel에 WORKER_URL·WORKER_SECRET 추가 → 시험 계정으로 저장이 done까지 가는지 확인
- 데스크톱 화면용 웹 API(GET /api/groups, GET /api/records/{id}) 만들고 데스크톱 VITE_SPACELOG_REAL_API 스위치 없애기 (dev-a-desktop.md A11)
- 팀 안내: 데스크톱 첫 실행 `Error: Electron uninstall`이면 `node node_modules/electron/install.js`, 설치본 빌드 전 apps/desktop/.env.production 만들기
- 다음 웹 작업 후보: 기록 넣기 창(B8), 빠른 분류 카드(B9), 기록 상세(B10), 새 그룹 만들기(B7)
- 시험 계정의 시험 그룹·기록(새 그룹 1·2·3 등) 정리
- Qdrant 다음 단계: 챗봇 검색(B11, 질문 임베딩 + user_id·제외 그룹 필터), 연관 기록, 이미 done인 기록 벡터 채우기(재가공), 주기적 재처리
- Vercel·Render 재배포 후 확인: 멈춘 기록 6개 done, Render 잠든 상태에서 저장 → `POST /process 202` → done → Qdrant 점 (이슈 #142)
- 팀 안내: 비밀값은 채팅에 붙이지 말고 `****`로 가리기 (/prompt가 비밀값 든 prompt는 건너뜀)

## 2026-11-30

### 오늘 한 일
- 홈 빈 상태 N1·N3·N5·N7(hasAnyRecord, '분류 안 된 기록' 숨김, 이번 주 안내 토스트, 물어보기 말풍선)과 웹 기록 넣기 창 features/add-record (#154 머지, 이슈 #147)
- 새 디자인 기준 반영: 그룹 색 sky·gray·red(migration 20261130100000, 호스팅 적용), 토스트 하단 76px·말풍선 위·body 포털, 기록 넣기 F-17 ④(링크·글 항목, 뒤로 가기로 닫기), 명세 03·05·06·08 (#159 머지, 이슈 #157)
- 그룹을 고르면 [전체 보기 | 그룹별 보기] 숨김, 토스트가 Space 버튼(목록 창 안)에서도 화면 기준 자리에 뜨게 수정 (#159)
- 홈 Space 보기: three.js 엔진(widgets/space-view/lib/engine.ts), 행성·기록 점·우주인, 착륙·E·검색 결과·빈 상태, 보기 기억 쿠키, record_group.shape migration 20261130120000(호스팅 적용) (#164 머지, 이슈 #162)
- Space 그룹 창(이름·기간 칩·체크 이동/삭제·수정·합치기·삭제), 새 그룹 만들기(NewGroupForm), 비행 안내 키 칸, features/manage-group·shared/api/removeRecords (#164)
- 이미지 용량 검토: Cloudinary 대신 쓰는 크기로 미리 줄인 파일 + /space 장기 캐시 권장 (코드 변경 없음)
- PR #156(11-29 daily 기록) 머지 확인, 로컬 브랜치 정리
- 그룹 QA 반영: 목록 창 그룹 행 … 메뉴, '분류 안 된 기록' 편집 잠금, 행성 썸네일 (#180)
- 기록 상세 1단계 widgets/record-detail(메모 자동 저장·링크·그룹 옮기기·삭제) (#186), AI 분석 /api/records/{id}/analysis (#192), 함께 볼 만한 기록·돌아가기 띠·가공 서버 분석 재시도 (#196), 기록 상세 AI 추천 (#199)
- 빠른 분류 카드 UnsortedCards와 빈 목록 머리줄 (#207)
- 물어보기 챗봇 1단계(스트리밍 /api/chat, chat_conversation·chat_message) (#215), 2단계(기록으로 저장·바로가기·길잡이·버튼 끌기·이어 묻기) (#224), 3단계(묶음 분석 보고서·긴 답 새 창·기록 하나 분석·AI 추천) (#238) — PRD 물어보기 ✅
- 다른 담당 자막 migration과 버전 20261130140000 충돌 → 챗봇 migration을 20261130150000으로 바꾸고 호스팅 기록 repair 후 자막 migration 적용 (#215)
- AI 연결(MCP): 연결 키 4단계·관리·폐기, app/api/mcp 도구 6개, AI가 지운 기록 30일 보관(trashed_at), 'AI로 저장' 표시, 챗봇 설정 '분류 안 된 기록' 잠금, migration 20261130180000 호스팅 적용 (#251) — PRD MCP ✅
- Claude 커넥터 요청 헤더 안내를 이름·값 칸에 맞게, 값에는 키만 복사 (#256)
- MCP 연결 키를 너그럽게 받기(x-api-key·Bearer·접두어), 키 없음 401·틀린 키 403, 키 만들기 창 복사 시 스크롤 없앰 (#263, 이슈 #261)
- 다른 사람 Vercel·Netlify 배포 시 바꿀 것(환경변수·Supabase Redirect URLs·데스크톱 웹 주소·MCP 주소) 정리, 배포가 Vercel 횟수 제한으로 실패해 #263 미반영이었던 것 확인 (코드 변경 없음)
- AI 연결 인증을 OAuth로 전환: Supabase OAuth 2.1 서버(대시보드 켬·동적 등록 켬), app/api/mcp Bearer 확인, /.well-known/oauth-protected-resource, 동의 화면 /oauth/consent, 연결 창 3단계·연결된 앱 목록·끊기, 키 코드 삭제 (#278 머지, 이슈 #274, main 반영 #279)
- 웹 QA 4건: 모바일 목록 머리줄 z-20, 추천 칩 '이번 주 기록 알려주세요' 삭제, 챗봇 대화 목록 늦게 와도 묻는 화면 유지·열기 실패 토스트, 메모·하이라이트 'AI 분석하기'(웹·worker, AI로 저장 기록은 숨김) (elvinleeys/fix/web-qa-1130, 이슈 #282) (커밋 전)
- AI 분석 멈춤 수정: worker가 분석하지 않는 형식이면 failed, 켜질 때 analyzing인 기록을 failed로(store.fail_analyzing), '발표 준비 회의록' analyzing → none 되돌림(호스팅 DB 1건) (같은 브랜치) (커밋 전)

### 막힌 곳
- 형식·크기 초과 파일 안내 방식이 화면정의서에서 미정 (지금은 빨간 글자로 넣기 막음, docs/spec/screens/05-add-record.md [확인 필요]) → 디자인 담당 결정
- Space 처리 중 기록 표시·휴대폰 이동 방식은 시안대로 두고 [확인 필요] 유지 (docs/spec/screens/03-space.md) → 디자인 담당 결정
- design.md와 tokens.md 값 차이(로딩 점 1s/0.15s vs 1.2s/0.16s, 글자·모서리 단계), tokens.md에 없는 panel-left-open·close 아이콘 (PR #159에 질문) → 디자인 담당 답변
- Claude 웹·데스크톱 커스텀 커넥터 '요청 헤더' 칸이 베타라 일부 요금제에서 안 보일 수 있음 (MCP 키 3단계 Claude 탭, apps/web/src/features/connect-ai/ui/KeyCreateDialog.tsx) → 실제 Claude 계정으로 연결 확인 필요 → 해결: OAuth로 바꿔 요청 헤더 없이 서버 주소만 넣음 (#278)
- AI가 지운 기록(30일 보관) 복구 화면 없음 (docs/open-questions.md 'MCP') → 디자인 담당 화면 결정
- 챗봇 명세의 긴 답 새 창 자리('왼쪽'·1280px)가 시안(오른쪽·가운데)과 달라 시안 기준으로 구현 (docs/spec/screens/08-chat.md) → 디자인 담당 확인
- 실제 Claude 커스텀 커넥터로 OAuth 연결은 아직 확인 못 함, 로컬 MCP SDK 시험만 통과 (apps/web/src/app/api/mcp/route.ts) → 배포 후 Claude에서 서버 주소만 넣고 [연결] → [허용] 확인 필요
- 연결 키 테이블 삭제 migration 미적용 (supabase/migrations/20261130190000_drop_ai_connect_key.sql) → Claude 연결 확인 뒤 호스팅 적용 승인 필요
- 동의 화면은 Supabase Site URL 도메인에서만 열림 (지금 https://spacelog-test.vercel.app, apps/web/src/views/oauth-consent) → 운영 주소를 정하면 Site URL 맞추기

### 실패한 접근
- 시안 엔진처럼 행성 색을 canvas `ctx.filter`로 칠하려 함 → Safari(macOS)가 canvas filter를 지원하지 않아 미리 칠한 webp 파일로 바꿈 (apps/web/src/widgets/space-view/lib/engine.ts)
- 이름표를 Tailwind `-translate-x-[9999px]`로 숨긴 뒤 style.transform으로 위치를 씀 → Tailwind v4 translate 속성과 transform이 함께 적용돼 화면 밖에 남음 (engine.ts 이름표) → style.transform으로만 숨김
- 기록 넣기 뒤로 가기를 deps가 있는 useEffect popstate 리스너로 처리 → Next가 popstate를 먼저 처리하며 리렌더해 리스너가 빠져 창이 안 닫힘 (apps/web/src/views/home/ui/HomeActions.tsx) → 저장 후 동작을 ref로 읽고 deps를 seed만
- 토스트를 tokens.md 문구대로 기간 바 아래로 옮김 → 일반 토스트는 시안상 하단이라 사용자 지적 (apps/web/src/shared/ui/Toast.tsx) → 하단 76px로 되돌림
- `npx supabase db push` → `failed to connect to postgres: ... dial error (connect ECONNREFUSED 127.0.0.1:54322)` (CLI 3.4.0 기본 대상이 로컬, supabase/migrations/20261130100000_group_color.sql 적용 중) → `--remote` 붙여 실행
- 새 그룹 색상 칸에 그룹 창 머리 썸네일 비율을 그대로 씀 → 고리가 옆 칸에 닿고 탐사선이 원 밖으로 나감 (apps/web/src/entities/group/ui/PlanetThumb.tsx) → 시안 npLooks 값의 swatch 비율 추가
- `supabase db push --remote --yes`로 자막 migration을 바로 적용하려 함 → 호스팅에 이미 `20261130140000`(챗봇)이 기록돼 자막 migration이 적용된 것으로 보여 건너뛸 상황 (supabase/migrations/20261130140000_record_source_text.sql) → 챗봇 쪽을 150000으로 바꾸고 `migration repair` 후 `--include-all`로 적용
- 우주먼지 길잡이를 setShown 직후 setTimeout(0)으로 위치를 잡음 → 구슬이 그려지기 전이라 `ref` null, 화면 왼쪽 위에 멈춤 (apps/web/src/widgets/chat-panel/ui/GuideOrb.tsx) → useLayoutEffect로 그린 뒤 위치 지정
- MCP store 테스트에서 저장 검사에 group_id를 넘김 → `그룹을 찾을 수 없어요` (validateCreateRecordRequest가 UUID만 받음, apps/web/src/app/api/mcp/_lib/store.ts) → 그룹은 이름으로 이미 골랐으므로 검사에서 뺌
- bash heredoc 안의 python 스크립트로 TS를 고침 → `\n`·`\\b`가 바뀌어 `SyntaxError: Unterminated string literal` (route.test.ts 등) → 스크립트를 파일로 써서 실행
- 연결 키(x-api-key 요청 헤더)로 Claude 커스텀 커넥터 연결 → `SpaceLog 로그인 서비스에 등록하지 못했습니다 ... ofid_2b2dd9527bb013d1` (키가 안 맞으면 401이라 Claude가 OAuth 등록 시도, apps/web/src/app/api/mcp/_lib/auth.ts) → 키를 너그럽게 받기·403(#263) 뒤 OAuth로 전환(#278)
- OAuth 시험에서 Playwright page.route로 Site URL(spacelog-test) 동의 화면 이동을 로컬로 돌리려 함 → 리다이렉트로 넘어간 요청은 가로채지 못해 배포 로그인 화면에서 `Page.fill: Timeout 30000ms exceeded` (임시 시험 스크립트 check_oauth_flow.py) → 주소에서 authorization_id를 꺼내 로컬 /oauth/consent를 직접 엶
- 대화 열기 재현을 TaskStop으로 끈 줄 알았던 옛 개발 서버(포트 3000)에서 함 → `Error: Jest worker encountered 2 child process exceptions, exceeding retry limit` 로 GET /api/chat/conversations/{id} 500 (apps/web/src/app/api/chat/conversations/[id]/route.ts) → 남은 next 프로세스를 끄고 새로 띄우니 200, 코드 문제 아님
- 대화 목록이 뜨기 전에 항목을 눌러 재현 → 실제로는 추천 칩이 눌려 `POST /api/chat`이 나감 (widgets/chat-panel/ui/ChatThread.tsx 칩) → 목록이 다 뜬 뒤 누르도록 바꾸고, 이 순간에 목록이 대화를 덮는 문제는 ChatPanel에서 고침

### 다음 할 일
- 이미지 최적화: 행성·우주인을 쓰는 크기로 미리 줄인 파일(3D 512px·썸네일 96px)과 next.config headers로 /space 장기 캐시
- B7 남은 것: 목록 창 그룹 행 메뉴(…·꾹 누르기), 끌어다 놓아 그룹에 넣기
- B10 기록 상세(그룹 창 기록 줄 '>' 연결), B9 빠른 분류 카드, B11 챗봇
- 저장 창 AI 그룹 추천(2순위)을 붙일 때 준비 화면 문구를 '알맞은 그룹을 찾고 있어요'로
- 시험으로 넣은 유튜브 링크가 '처리 실패' → 가공 서버(Render) 영상 자막 처리 원인 확인
- 그룹 창은 그룹 기록 200개까지만 불러옴 → 기록이 많은 그룹의 개수 표시 보완
- 가공 서버(Render) 다시 배포: AI가 지운 기록 30일 정리(pipeline.purge_trashed)와 분석 재시도 반영
- 배포 웹(Vercel)에 챗봇 환경변수 AI_PROVIDER·AI_API_KEY·EMBEDDING_API_KEY 넣고, 배포 주소 + /api/mcp로 Claude Code 실제 연결 확인
- 연결 키 5개 제한을 DB에서도 막을지 검토 (지금은 features/connect-ai/api/keys.ts 서버 액션만)
- B12 남은 것: 닉네임 수정, 이메일 펼치기(⌄) / 공통 상태(화면정의서 0-7: 첫 로딩·404·연결 끊김 띠·로그인 만료)
- 로컬 브랜치 elvinleeys/feat/web-mcp 정리 (#251 머지됨)
- 배포 웹에서 Claude 커넥터 OAuth 연결 확인(기존 커넥터 지우고 서버 주소만), 확인되면 20261130190000 migration 호스팅 적용
- MCP 저장 기록의 종류 표시가 '텍스트 · 텍스트 · 40자'로 겹침 → app/api/mcp/_lib/store.ts 종류 만들기 확인
- QA 4건(elvinleeys/fix/web-qa-1130) 커밋·PR, 배포는 가공 서버(Render) 먼저 → 웹 (먼저 웹만 나가면 메모 AI 분석이 '분석 중'에 멈춤)
- 기록 상세 종류 줄도 '텍스트 · 텍스트 · 38자'로 겹침 → entities/record describeRecord 확인
