# 개발자 A · 데스크톱 앱
맡는 폴더: apps/desktop (+ packages/shared/src/collect 주 담당, 제안) (+ apps/worker는 개발자 B와 함께, dev-b-web.md B4)
읽을 것: apps/desktop/CLAUDE.md, docs/spec/screens/01-desktop-collector.md, 02-login.md, docs/spec/features/f01·f02·f03

## 작업 목록
- [x] A1. Electron 프로젝트 세팅 — 개발·빌드는 electron-vite, 설치 파일은 electron-builder (`npm run dist -w apps/desktop`)
- [x] A2. 로그인: 127.0.0.1 임시 서버 → 브라우저로 웹 로그인 → 콜백으로 일회용 코드 수신 → PKCE로 토큰 교환 → 임시 서버 종료
  - 실제 웹 로그인에 연결됨 (`src/main/auth/web.ts`): '{웹 주소}/login?port=&challenge=&state=' → 'POST /api/auth/desktop/token', 갱신은 'POST /api/auth/desktop/refresh' (docs/spec/screens/02-login.md). 웹 주소는 환경변수 `SPACELOG_WEB_URL` (기본 http://localhost:3000)
  - 웹 담당 B2(로그인 페이지, 콜백 이동)와 맞물림. 넘기는 값의 형식은 둘이 먼저 합의
  - 2026-11-29부터 데스크톱 로그인 연동(설치본 웹 주소, 실제 로그인 확인)은 웹 담당이 맡는다 (데스크톱 담당과 합의)
  - 설치본의 웹 주소는 빌드할 때 넣는다: `apps/desktop/.env.example`을 복사해 `.env.production`을 만들고(`MAIN_VITE_WEB_URL=https://web-ten-delta-98.vercel.app`) `npm run dist`. 빠뜨리면 설치본이 localhost:3000으로 로그인을 시도한다. 실행할 때 `SPACELOG_WEB_URL`을 주면 그 값이 먼저다
  - macOS는 확인 못 함 (웹 담당 노트북이 Windows): 임시 서명이라 새 빌드를 설치하면 키체인 복호화에 실패해 다시 로그인해야 할 수 있음. dmg는 공증이 없어 첫 실행은 우클릭 → 열기. 맥 사용자 확인 필요
  - 가짜 웹 로그인(`src/main/auth/fake-web.ts`)은 개발용으로 남김. 웹 서버 없이 띄울 때 `SPACELOG_FAKE_LOGIN=1`
- [x] A3. 항상 위에 떠 있는 우주 비행사 캐릭터 창
- [x] A4. 끌어다 놓기 수집: 브라우저 주소(URL·영상 링크), 이미지, 파일
- [x] A5. 올리기 전 검사: 지원 형식(csv, txt, md, jpeg, jpg, png, svg, HTML, PDF), 10MB
- [x] A6. 캐릭터 메뉴: 클립보드 붙여넣기, 메모, 화면 캡처, 파일선택, 웹 열기, 앱 종료
- [x] A7. packages/shared/src/collect 수집 함수 (기록 생성 → 업로드 → 완료 알림) + Vitest 테스트
  - `collectRecord`. 업로드 완료 알림은 웹의 `POST /api/records/{id}/uploaded`를 부른다 (웹에 구현됨). 앱은 아직 가짜 응답(`shared/api/mock.ts`)을 쓴다
- [x] A8. 저장 결과 표시: 캐릭터 옆 말풍선 (올리는 중, 업로드 완료, 가공 완료, 형식·크기 오류, 저장 실패, 가공 실패)
- [x] A9. 저장 창: 그룹 선택 ('분류 안 된 기록' 기본, 다른 그룹 고르기, 새 그룹 만들기. AI 추천 없음), 출처 주소 선택 입력
- [x] A10. 트레이 메뉴(로그인·로그아웃, 웹 열기, 컴퓨터를 켜면 자동 실행, 앱 종료)와 앱·트레이 아이콘 (로고 G1)
- [ ] A12. (2순위, 1순위 웹 기록 상세 AI 추천 이후) 저장 창 추천 흐름: 놓으면 바로 업로드 → '추천 중'(최대 5초) → 추천 그룹 미리 선택 + '✦ AI 추천' 뱃지, 저장하지 않고 닫으면 미리 올린 기록 삭제 (screens/01-desktop-collector.md, F3). 추천 결과를 받는 API는 웹 담당 B5와 합의
- [x] A11. 실제 서버 연결: 가짜 응답(`shared/api/mock.ts`)을 지우고 실제 구현(`shared/api/real.ts`)으로 교체
  - 경로: 화면 → IPC → `src/main/collect` → 웹 API (토큰은 `accessToken()`). 저장은 `collectRecord`, 그룹 목록 `GET /api/groups`, 그룹 만들기 `POST /api/groups`, 기록 상태 `GET /api/records/{id}`
  - 그룹 색은 서버가 이름(`blue` 등)으로 주고, 화면에서 색상 코드로 바꿔 칠한다 (`entities/group`의 `GROUP_HEX`)
  - 영상 링크는 main이 유튜브 자막을 받아 기록 생성 요청에 함께 보낸다 (`src/main/collect/transcript.ts`, 8초 제한, 못 받으면 그냥 저장)
  - 남은 것: 저장 창 AI 추천 미리 선택 (`suggested_group_id`, f03 2순위)

## 다른 담당과 맞물리는 곳
- 웹 B3의 수집 API가 있어야 실제 저장이 된다. API 완성 전에는 함께 정한 요청·응답 타입으로 개발한다
- 저장 창은 웹 기록 넣기 창(B8)과 같은 그룹 목록 조회, 새 그룹 만들기를 쓴다. 웹 화면만이 아니라 앱에서도 부를 수 있는 API로 열려 있어야 한다 (웹 담당과 합의)
- 가공 완료·실패를 말풍선으로 알리려고 기록의 처리 상태를 3초마다 조회한다. 기록 하나의 상태를 돌려주는 API가 필요하다 (웹 담당과 합의)

## 시작 전에 정할 것
- 토큰 보관 위치 (docs/open-questions.md)
