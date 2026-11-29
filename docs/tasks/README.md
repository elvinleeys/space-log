# 작업 분담

개발자 2명이 데스크톱 앱과 웹으로 나눈다. FastAPI 가공 서버(apps/worker)는 웹 담당에 포함한다.
디자이너 2명(ssi, jhw)은 기능·화면별로 나눈다. 아래 '디자인 기능 전담'을 본다.

| 담당 | 파일 | 맡는 폴더 |
| --- | --- | --- |
| 개발자 A · 데스크톱 | [dev-a-desktop.md](dev-a-desktop.md) | apps/desktop |
| 개발자 B · 웹 | [dev-b-web.md](dev-b-web.md) | apps/web, apps/worker |
| 디자이너 · ssi, jhw | 이 파일 아래 '디자인 기능 전담' | docs/design, docs/screen-definition |
| 함께 | 이 파일 아래 '함께 할 일' | packages/shared, packages/ui, supabase/migrations |

## 진행 순서 (제안)
1. 함께 할 일: 두 사람이 같은 약속 위에서 시작하도록 공통 기반을 먼저 만든다
2. 수집 흐름 끝까지: 데스크톱에서 넣은 기록이 Storage → 가공 서버(FastAPI) → DB·Qdrant까지 가는 것을 먼저 완성한다. 시연 가능한 첫 단위다
3. 찾기: 메인 우주, 행성 패널, 목록, 상세, 물어보기
4. P1: 연결, 블랙홀, 재발견 메모 (설문 결과로 근거 판단)

## 함께 할 일 (제안)
- 모노레포 세팅: 루트 package.json의 workspaces, Vitest, 린트 설정
- Supabase 프로젝트, 구글 로그인 설정, 기본 테이블 migration (docs/database.md의 user·record_group·information_record)
- packages/shared/src/types: 기록·그룹·처리 상태 타입
- 수집 API 약속: 기록 생성·업로드 권한·완료 알림의 요청과 응답 형식을 먼저 정해 packages/shared에 타입으로 둔다. 이게 정해져야 데스크톱이 웹 API 완성 전에도 개발할 수 있다
- packages/shared/src/collect의 주 담당은 데스크톱(A), 리뷰는 웹(B)으로 두는 것을 제안한다 [확인 필요]

## 작업량 메모
웹 담당(B)의 범위가 데스크톱(A)보다 훨씬 크다. 데스크톱 작업이 끝나면 A가 웹의 일부(예: 기록 넣기 창, 설정 화면)를 넘겨받는 식으로 조정할지 팀에서 정한다 [확인 필요].

## 디자인 기능 전담
개발자가 화면·동작을 물어볼 때 먼저 찾을 사람이다. 화면 번호(F-번호, N번호)는 `docs/screen-definition/screen-definition.md` 기준이다. 1차가 먼저 답하고, 2차는 1차를 보조한다.

| 기능 | 1차 | 2차 | 비고 |
| --- | --- | --- | --- |
| F-17 기록 넣기(수집 플로우) | 공동 (ssi, jhw) | - | 정의서 문구 수정은 ssi도 진행 |
| F-25 모바일 형식 | 공동 (ssi, jhw) | - | 사이드바를 함께 작업 |
| F-18 물어보기 버튼 | ssi | 없음 | |
| F-22 자주 묻는 질문 | ssi | jhw | |
| F-19~21 챗봇 창·답·긴 답, F-23 챗봇 설정 | jhw | ssi | |
| MCP 연동 | jhw | 없음 | 화면과 인증 방식 질문 모두 jhw가 책임 |
| F-26 로그인·로그아웃, N1~N8 빈 상태 등 예외 상황 | ssi | jhw | |
| F-01~04 목록 창·보기 전환·기간 바·검색, F-06~10 List·Space·그룹 창 | ssi | jhw | |
| F-05 그룹 관리 | ssi | jhw | B(그룹 메뉴)·C는 jhw와 함께 작업 |
| F-11~16 기록 상세·메모·AI 분석·삭제 | ssi | jhw | |
| F-24 설정·계정 | ssi | jhw | |

- 산출물(시안 HTML, 화면정의서, `docs/design/` 기준 문서, 에셋)은 디자인팀이 함께 관리한다.
- 화면정의서는 각자 만든 화면을 서로 크로스체크하며 오류도 함께 검토한다. 초안 작성은 jhw, 총 취합·업데이트는 ssi가 맡는다.
- 발표·PPT와 로고는 jhw, 시연 영상은 ssi가 맡는다.
- 논의는 슬랙, 기록과 확인 요청은 PR 코멘트로 남긴다.
- 디자인 QA(개발된 화면이 시안과 맞는지 확인) 담당은 아직 정해지지 않았다 [확인 필요].

## Claude Code로 작업할 때
- 작업 하나를 시작할 때: "docs/tasks/dev-a-desktop.md의 A4를 하자. 관련 명세를 먼저 읽고 계획부터 보여 줘"
- 명세의 [확인 필요]를 만나면 Claude가 선택지를 주고 묻도록 CLAUDE.md에 적혀 있다. 답을 정하면 docs/open-questions.md에서 지우고 docs/decisions.md에 한 줄을 추가한다
- 끝난 작업은 아래 목록의 체크 박스를 PR에서 함께 체크한다
