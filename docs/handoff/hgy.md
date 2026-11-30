## 2026-11-28 

### 오늘 한 일
- 데스크톱 수집앱 1단계를 올림: 캐릭터, 메뉴, 저장 창, 말풍선, 웹 로그인 흐름 (서버는 가짜 응답) (#61)
- 캐릭터 자리 고정, 네 모서리 크기 조절, 잠시 내리기 (#62)
- 가공 서버 자동 가공: 형식별 글자 추출, 원문 조각, 처리 상태 변경 (#66)
- 수집앱에서 10MB 넘는 jpg·png 줄여서 넣기, 영상 링크는 유튜브만 (#67)
- 가공 서버 이미지 AI 설명(#69)과 AI 회사·키·모델 설정(#72)
- 수집앱 저장 창의 AI 추천 제거(#91), 공통 수집 함수 `collectRecord`(#92), 가공 서버 그룹 추천·AI 분석(#93)
- 로고(G1) 아이콘, 트레이 메뉴, `packages/ui`의 Logo 컴포넌트, electron-builder 설치 파일 (#88)
- 설문 진행과 결과 정리 이슈(#60), 시안 B 디자인 문서(#58) 정리

### 막힌 곳
- 수집앱이 부를 실제 API(기록 생성, 업로드 완료 알림, 그룹 목록, 기록 상태 조회)가 아직 없음 → 웹 담당 API 필요
- 가공 서버가 쓸 AI 회사와 키 미정 → 팀 결정 필요

### 실패한 접근
- 수집앱 저장 창에 AI 그룹 추천을 설정(끔·버튼·자동)으로 넣음(#71) → 명세가 AI 추천 1순위를 웹 기록 상세로 바꿔 같은 날 코드를 지움 (#91)

### 다음 할 일
- 데스크톱 로그인을 실제 웹 로그인에 연결 (A2)

## 2026-11-29

### 오늘 한 일
- 데스크톱 로그인을 실제 웹 로그인에 연결, 트레이 로그아웃 추가 (#108)
- 가공 서버가 실제 Supabase를 읽고 쓰게 준비: service_role 권한 migration(#111), Supabase 주소 이름 맞추기(#109)
- 수집앱 저장을 실제 서버로 보내는 통로와 개발용 스위치 `VITE_SPACELOG_REAL_API` (#114)
- 캐릭터를 내려 둔 + 상태에서도 끌어서 옮기기 (#115)
- 가공 서버를 Render에 Docker로 배포: `apps/worker/Dockerfile`, 배포 안내 문서 (#131)
- 맥 설치 파일(arm64·Intel) 빌드, 설치본에서 로그인·재로그인·덮어쓰기 설치 확인
- 수집앱 로그인 완료 페이지에 로고와 배경 적용 `apps/desktop/src/main/auth/loopback-server.ts` (커밋만, PR 전)
- 팀원이 붙인 Qdrant 연결(#137)에 맞춰 Render 환경변수 7개를 넣고 main으로 재배포

### 막힌 곳
- 배포 웹에서 넣은 기록이 `queued`에서 멈춤: Render 로그에 `GET /health` 200만 있고 `POST /process`가 한 번도 오지 않음 (apps/web/src/shared/api/worker.ts) → 웹 담당이 Vercel의 `WORKER_URL`·`WORKER_SECRET`과 요청을 기다리지 않는 코드를 확인해야 함
- 그룹 목록·기록 상태 조회 API가 없어 수집앱 실제 서버 연결(A11, #113)을 끝내지 못함 → 웹 담당 API 필요
- 오래 `queued`인 기록을 다시 처리하는 주기적 재처리가 없음 (apps/worker/CLAUDE.md) → 실행 방식 결정 필요
- 웹 로그아웃이 수집앱에 바로 연동되지 않음, 앱의 '웹 열기'에서 자동 로그인 여부 미정 → 웹 담당과 로그인 연동 범위 합의 필요

### 실패한 접근
- 저장소 폴더(iCloud 동기화) 안에서 `npm run dist` → 서명 단계에서 `resource fork, Finder information, or similar detritus not allowed` (apps/desktop/package.json) → 출력 폴더를 Downloads로 바꿔 빌드
- `docker run -v`로 저장소 폴더를 붙여 컨테이너에서 pytest → 끝나지 않고 멈춤 (apps/worker/Dockerfile) → `docker cp`로 테스트 폴더를 넣어 119개 통과
- 비밀값 없는 요청이 401이라 Render에 `WORKER_SECRET`이 들어 있다고 판단 → 값이 비어 있어도 같은 401 `X-Worker-Secret이 맞지 않음`을 돌려줘 구분되지 않음 (apps/worker/main.py:64)

### 다음 할 일
- 웹 담당 확인 뒤 수집앱에서 다시 저장해 `queued → done`과 벡터 저장 확인, 시험 기록 6개 삭제

## 2026-11-30

### 오늘 한 일
- 수집앱을 실제 서버에 연결: 웹 조회 API 2개(그룹 목록, 기록 상태)와 수집앱 `shared/api/real.ts`, 가짜 응답 제거 (#171, #173)
- 원문을 못 가져온 링크·영상은 실패 대신 링크만 저장 (#179)
- 수집앱이 유튜브 자막을 받아 가공 서버로 넘기기, 배포 환경에서 자막 9,739자로 벡터 10개 확인 (#185)
- 새로 설치한 앱의 첫 실행에서 창이 안 뜨던 문제 수정 (#190)
- 설치 파일을 GitHub Releases `desktop-v0.0.0`에 올림: 맥 2개, Windows 1개
- 웹 계정 영역, Google 연동하기·연동 해제, AI 연결 화면(화면만) (#202)
- 로그인이 끊기면 수집앱이 로그인 안내로 돌아가게, 웹 로그아웃은 그 브라우저만 (#205)
- 원문 조각을 문장·줄 경계에서 자르기(#211), 수집앱이 넘긴 영상 자막을 `record_source_text`에 남기기(#212)
- README 서비스 소개·기능 정리와 수집앱 그림 2장 (#213, #214, #216)
- 수집앱으로 넣은 파일·웹 링크 기록에서 AI 추천과 AI 분석이 되는 것 확인
- 웹 로고를 G1으로 바꾸고 탭 아이콘·미리보기 그림 추가 (#218)
- 웹 랜딩 페이지와 수집앱 설치 창(#226), 설정에서 수집앱 설치하기(#229)
- 배포 환경에서 수집앱으로 넣은 영상의 AI 분석 `done` 확인, Windows에서 수집앱 동작 확인
- README 기능 갱신과 시스템 아키텍처·기술 스택 작성(#231), 랜딩 명세 정리(#232)
- Space 그림 줄이기: 행성 2.6MB → 1.15MB, 우주인 1.1MB → 0.62MB, 썸네일 따로 (#235)
- 남아 있던 글자 로고를 G1으로(#240), 설치 파일 3개 다시 만들어 릴리스 교체
- 랜딩 카드 차례 돌리기(#241), 랜딩 앞 표지와 떠다니는 움직임(#249)
- PRD 최종본(맨 위 `PRD.md`), 팀 위임 로그 초안, 제출서 (PR 전)
- Vercel 한도로 영섭 님 배포가 막혀 내 Vercel에 확인용 배포를 만듦: https://spacelog-test.vercel.app (CLI 배포, 자동 배포 아님)


### 막힌 곳
- #212 이전에 넣은 영상 기록은 AI 분석이 계속 `failed`: 자막을 남기지 않았음 (apps/worker/analysis.py:112) → 수집앱으로 다시 넣어야 분석됨
- 인텔 맥용 설치 파일을 실제 기기에서 실행해 보지 못함 (apps/desktop/electron-builder.yml:24) → 인텔 맥에서 설치 확인 필요
- 인터넷에서 받은 맥 설치 파일의 경고 화면 미확인: `spctl`이 설치한 앱을 `rejected`로 판정 (apps/desktop/electron-builder.yml:18) → 실제로 받아 열어 보고 안내 문구 확인 필요
- AI 연결은 화면만 있음: 서버 주소·헤더 이름·키 최대 개수가 미정 (docs/spec/features/f10-mcp.md) → 팀 결정 필요
- 시험 기록 24개가 `deleting`으로 남음: 가공 서버 권한에 delete가 없음 (supabase/migrations/20261129130000_worker_service_role_grants.sql) → 프로젝트 주인의 SQL 필요
- 웹 배포가 Vercel 하루 한도에 걸림: `Deployment rate limited — retry in 24 hours.` (PR #246, #250 배포 상태) → 랜딩 표지(#249)가 main에는 있지만 배포 안 됨. 한도가 풀리면 영섭 님이 main Redeploy


### 실패한 접근
- 영상 자막을 가공 서버에서 직접 받기 → 배포 서버(Render)에서는 유튜브가 요청을 막아 `자막 없음`으로 떨어짐 (apps/worker/pipeline.py:147) → 수집앱이 받아 넘기는 방식으로 바꿈
- 링크만 저장을 `extract_sources` 안에 넣음 → AI 분석이 같은 함수를 써서 `test_링크_기록은_원문을_다시_가져와_분석한다`가 깨짐 (apps/worker/tests/test_analysis.py:138) → 저장 흐름에서만 쓰는 `_sources_or_link_only`로 분리
- 같은 빌드를 다시 설치해 첫 실행 창 문제를 재현하려 함 → 4초 만에 정상으로 떠서 재현되지 않음 (apps/desktop/src/main/index.ts:44) → 새 빌드를 설치해 키체인 창이 뜨는 조건에서 확인
- Google 연동을 Supabase 설정 확인 없이 눌러 봄 → `manual_linking_disabled` (apps/web/src/features/link-google/api/linkGoogle.ts:17) → 프로젝트 주인이 수동 계정 연결을 켠 뒤 성공
- 이미 Google로 가입한 계정으로 연동 → `identity_already_exists` (apps/web/src/app/auth/callback/route.ts:18) → 계정 고르기 화면을 항상 띄우고 따로 안내하게 고침
- 쇼츠 영상으로 자막 넘기기를 확인하려 함 → 자막이 짧아 벡터가 1개라 서버가 직접 받은 경우와 구분되지 않음 (apps/worker/pipeline.py:47) → 서버 기록에 `받은 자막 N자 사용` 줄을 더하고 긴 영상으로 다시 확인
- 랜딩 문구 'AI가 분류 추천을 해줘요'를 지금 동작과 다르다고 명세에 '확인 필요'로 올림 (docs/spec/screens/12-landing.md:27) → 웹은 넣은 기록에 분류 추천을 해 주므로 맞는 문구였음. 항목을 지움 (#232)
- 랜딩 표지를 '본 것'으로 처음에 적음 → 개발 모드가 효과를 두 번 실행해 표지가 바로 건너뛰어짐 (apps/web/src/views/landing/ui/LandingCover.tsx:46) → 사라질 때 적도록 옮김

### 다음 할 일
- Vercel 한도가 풀리면 main 다시 배포 (영섭 님). 그전까지 웹 변경은 테스트 사이트에 손으로 다시 배포해 확인
- Supabase Redirect URLs에 `https://spacelog-test.vercel.app/**` 추가 (영섭 님, Google 로그인용)
- 제출 파일 이름·위치 맞추기: `docs/위임로그/한가영.md`, `prompts/`, `db.md`, `git.md`
- README에 고른 메뉴 표와 역할 표, 제출서 빈칸(시연 영상, 발표 자료)
- 시험 기록과 시험용 그룹 삭제
