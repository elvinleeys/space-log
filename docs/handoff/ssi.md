## 2026-11-28

### 오늘 한 일
- A/B 테스트 결과와 회의 결정 정리, 함께 볼 만한 기록 이름 통일 (#50)
- 시안 프로토타입 v1 HTML 업로드 (#52)
- 시안 파일 위치(docs/design/) 결정을 decisions.md에 기록 (#56)
- v3 시안·화면정의서 업로드 계획 수립, 이슈 #57 생성
- 머지된 팀원 작업을 반영해 shinseonyi/docs/design-v3를 origin/develop 최신으로 이동 (docs/design/에 겹치는 파일 없음)
- develop 반영(merge commit 53caffd) 후 push, PR #73 생성 (Refs #57)
- docs/design/에 spacelog-prototype-v3.html, spacelog-login-v3.html, design.md 추가, design.md 이중 확장자와 핸드오프 경로 수정, lint·test 통과 후 커밋 5dd99c2
- 이슈 #57을 완료 처리하고 시안 파일 단일화 계획 수립, 이슈 #80 생성
- 시안 파일명 번호 제거(spacelog-prototype.html, spacelog-login.html), v1·v2 삭제, 문서 경로 수정, develop 병합 충돌 2번 해결 후 PR #94 생성 (Closes #80)
- 기록 넣기 AI 추천 흐름이 develop 결정·개발 계획과 다른 점을 PR #94 코멘트로 알리고, PR 설명을 "개발팀 승인 = 머지"로 수정

### 막힌 곳
- 화면정의서 v3 파일이 아직 준비되지 않음 → 이번 PR에 같이 올릴지 따로 올릴지 결정 필요 → 해결: 다음 PR에서 올리기로 함
- v3 PR을 팀원 작업 머지 전에 열지 후에 열지 → 결정 필요 → 해결: 팀원 작업이 머지돼 develop 최신을 반영함
- 시안 파일명을 단일 파일로 바꾸는 일 → 팀(슬랙) 합의 필요 → 해결: 슬랙에서 합의, decisions.md에 기록(3da2d85)
- 삭제할 시안 파일 목록 → 사용자가 따로 줄 예정이라 이번 PR에는 삭제를 넣지 않음 → 해결: v1·v2 삭제 목록을 받아 PR #94에 포함
- 기록 넣기 2단계 AI 추천 흐름을 개발 계획에 둘지 → 개발팀이 나중에 선택하기로 함 (PR #94 코멘트)
- PR #94 머지 → 개발팀 승인 필요, 빠르게 되지 않을 예정

### 다음 할 일
- PR #73 머지 여부 확인 (머지는 팀원 누구나 가능, 화면정의서가 남아 있어 #57은 닫지 않음)
- 화면정의서 v3를 docs/screen-definition/screen-definition-v3.md·.html과 images/로 다음 PR에 올리고 그 PR에서 Closes #57
- 합의되면 spacelog-prototype.html, spacelog-login.html 단일 파일로 정리하는 후속 PR과 decisions.md 한 줄 추가
- 받은 삭제 파일 목록으로 별도 PR 만들기
- PR #94 승인·머지 확인 (머지되면 #80이 닫힘). 머지는 개발팀 승인 후
- 승인되면 05-add-record.md 17번 줄, 11-28 결정 행, 작업 목록(A9·B5)을 새 방향에 맞추는 후속 PR (방향이 바뀌는 경우)
- 화면정의서 v3는 새 이슈를 만들어 다음 PR로 올리기 (#57은 닫힘)
- 팀 전달문(파일 단일화·수정 요약·AI 추천 개발 순서) 팀에 전달

## 2026-11-29

### 오늘 한 일
- 최신 화면정의서를 develop 기준 새 브랜치 `shinseonyi/docs/screen-definition-review`로 받아 총 취합 시안(`spacelog-prototype.html`, `spacelog-login.html`, `design.md`) 기준으로 점검하고 `docs/screen-definition/screen-definition.md`를 수정 (커밋 전)
- 확정 반영: 토스트 아래에서 76px(0-4·0-8), 챗봇 첫 탭 `FAQ`(F-19), 그룹 색 7가지(F-05), 되살리기 결정(5절·6절·4절 '이어보기'), 기록 넣기 파일 한도 10개·10MB·50MB (커밋 전)
- 기록 넣기(F-17) 구현 방식 ①②③④ 표와 디자인팀 추천 ④ 정리, 5절 11·12번과 7절 변경 이력 추가 (커밋 전)
- 화면정의서 파일 이름에서 `-v1` 삭제(`screen-definition.md·html`), 캡처 `f26-*` 4장을 `f25-*`로 변경, `docs/spec/README.md`·`docs/spec/screens/` 5개 링크 수정 (커밋 전)
- `docs/design/README.md`에 시안·화면정의서 파일 이름·올리는 방법·달라진 점 확인·이름 변경 시 바꾸는 것/바꾸지 않는 것 규칙 작성 (커밋 전)
- 플랜 승인 때 자동 생성된 이슈 #112의 제목·본문을 고치고 중복 #110은 닫음
- Claude Design 산출물을 저장소로 반영: 캡처 107장(`docs/screen-definition/images/`), 행성 62·캐릭터 46(`docs/design/assets/`), `tokens.md`·`screen-map.md`·`design.md`(모아보기·리마인드 용어 줄은 되살림) (커밋 전)
- `screen-definition.md`를 Claude Design md 기준으로 합치고 우리 수정 28줄·규칙 위반 4건(`p0-final` 별도 파일 줄, 모아보기·리마인드 삭제, 7절 지난 행 삭제, 개발팀 표기)을 고침 (커밋 전)
- `docs/design/README.md`에 캡처 `-390` 규칙, 에셋 이름 규칙(2-1절), `screen-map.md`·`tokens.md`·`assets/` 표 행 추가 (커밋 전)
- 새 `spacelog-prototype.html`(22MB) 오류 점검 후 `docs/design/`에 덮어씀: 이미지 38·svg 68·스크립트 8(3D 엔진 포함), Space 전환·행성·Tweaks ①~④·붙여넣기 동작 확인 (커밋 전)
- 기록 넣기 붙여넣기: 링크·붙여넣은 글을 메모 칸이 아니라 파일 목록 별도 항목으로 담기로 정하고 `screen-definition.md` F-17·F-11·5절 12번·7절에 반영, 붙여넣은 글은 개발팀이 반려해도 된다고 명시, 캡처 7장 교체 (커밋 전)
- `screen-definition.html`을 새로 받지 않고 직접 md와 같은 내용(붙여넣은 글 3곳, F-17 범례·흐름·규칙·문구, F-11 `담은 글`, 7절 행)으로 고침
- `design.md`·`docs/spec/screens/05-add-record.md`의 "메모 칸에 링크" 옛 문구를 링크·붙여넣은 글 별도 항목으로 수정
- 새 `spacelog-login.html`(번쩍임 수정)을 열어 정상 확인 후 `docs/design/`에 덮어씀. 사용자가 번쩍임 없음을 확인함
- `origin/develop`을 합치고(충돌 없음) lint·test(27개 파일 198개 통과) 후 브랜치를 푸시해 PR #149를 `develop`으로 생성, `Closes #112` 연결
- 이슈 #112용 로컬 커밋 4개: `e44ea9e`(화면정의서·캡처·에셋), `9c4cce7`(기록 문서), `377e6ce`(붙여넣기 문구), `8974e9e`(로그인 시안)

### 막힌 곳
- ④ P0 최종 제안의 시안 html·캡처가 아직 없어 `screen-definition.md` F-17의 ④ 칸은 흐름 설명만 있고 캡처 링크가 없음 (`docs/screen-definition/screen-definition.md:688`) → 디자인팀이 새 `spacelog-prototype.html`과 `f17-add-4.jpg` 업로드 필요 → 해결: 새 프로토타입과 캡처 107장(`f17-add-1~4`, `f17-memo-4` 포함)을 저장소에 반영
- 기록 넣기 구현 방식 ①②③④ 선택, AI 추천 버튼·AI 분석·챗봇 답·보고서 형식은 개발자 확인 전이라 미결 (`screen-definition.md` 5절 1·11번) → 개발자 결정 필요
- `design.md` 127번째 줄 제목이 "1100px 미만 = 모바일 형식"으로 경계를 하나처럼 적음 (시안·코드·명세는 1100px/760px 둘, `screen-definition.md` 5절 12번) → 새 시안 업로드 때 제목 정리 필요 → 해결: 새 `design.md`에서 "1100px 미만 = 모바일 형식, 760px 미만 = 창이 화면 가득"으로 고쳐져 반영
- 시안 파일에서 `addFlow` 선택값이 2개("2단계 (AI 추천)", "기존 (한 화면)")뿐이라 ②③과 맞는지 확인 못 함 → 새 시안 업로드 후 대조 필요 → 해결: 새 프로토타입 Tweaks에 ①자동 추천 ②버튼 추천 ③상세에서 추천 ④P0 최종 제안 4가지가 있음을 브라우저에서 확인
- `screen-definition.html`은 번들 파일이라 md 수정이 반영되지 않음 → 디자인 도구에서 다시 내보내기 필요 → 해결: 새로 받은 html은 63KB 일반 html이라 5곳을 직접 고침(새로 받는 중인 html은 오면 같은 문장 반영 필요)
- 390 캡처·f25는 250×540(폭 390 화면을 줄인 크기)이라 본문 글자가 작게 보임 (`docs/screen-definition/images/f01-list-390.jpg`) → 개발자에게 이 크기로 충분한지 확인 필요
- `screen-definition.md`가 이미지를 48장만 링크하고 390·N 캡처 59장은 파일 이름만 적혀 있어 클릭해도 안 열림 → md에 이미지 링크로 바꿀지 결정 필요
- 데스크톱 앱 명세 `docs/spec/screens/01-desktop-collector.md:34`는 "URL·메모·클립보드 글은 추천하지 않는다"인데 웹 기록 넣기는 링크·글도 추천 흐름을 탐 (`screen-definition.md` 5절 12번) → 개발자에게 웹·데스크톱을 맞출지 확인 필요
- 행성 이미지는 요청한 2배율이 아니라 원본 크기(640~1672px)이고 svg는 없음 → 개발자에게 안내 코멘트 필요(원본으로 충분한지, 2배율 시기) → 해결: PR #149 본문 `개발자 확인 사항`에 적음(개발자 응답은 대기 중)
- `design.md`·`docs/spec/screens/05-add-record.md`에 "메모 칸에 링크를 붙여 넣어도 된다"는 옛 문구가 남음 (`05-add-record.md:8`) → 링크·글 별도 항목 결정에 맞춰 수정 필요 → 해결: 두 문서의 옛 문구를 수정해 커밋 `377e6ce`에 반영
- 새로 받는 `screen-definition.html`에 오늘 md 반영(붙여넣은 글 3곳, F-17 범례·흐름, F-11 `담은 글`, 7절 새 행)이 들어갔는지 확인 필요 → 오면 확인 → 해결: 새로 받지 않기로 하고 같은 문장을 `screen-definition.html`에 직접 넣어 PR #149에 포함
- 리마인드 추가 화면에도 붙여넣기 수정이 같이 적용됐다고 보고됨 → 팀원이 제작 중이라 겹치지 않는지 확인 필요

### 실패한 접근
- 5절 되살리기 항목을 "미결 확인 전"에 지웠다가 되돌림 → 사용자가 "미결은 미결로 남겨"라고 해서 결정된 것만 다시 반영
- 6절 F-17 행의 "동작(AI 추천은 규칙)"을 "동작"으로 줄였다가 되돌림 → 총 취합 시안에 기록 넣기 AI 추천이 이미 있었음 (`screen-definition.md:1000`)
- 수정 여러 건을 한꺼번에 Edit하려 했으나 사용자가 거부 `The user doesn't want to proceed with this tool use.` → 줄 번호·지울 문장·넣을 문장을 먼저 보여준 뒤 적용
- `docs/decisions.md` 89번째 줄 링크를 새 파일 이름으로 고쳤다가 되돌림 → 결정 기록장은 당시 이름을 남기는 규칙
- 먼저 받은 프로토타입 html을 열었더니 Space 버튼이 안 눌리고 행성이 없음 → 묶음 파일에서 이미지 38→0, svg 60→9, 3D 엔진 `spacelog-3d` 누락(크기 22MB→8.7MB)이라 저장소에 복사하지 않고 재내보내기를 요청
- md 3-way 병합(`git merge-file`)을 시도 → 충돌 113곳이라 포기하고 줄 단위 비교로 바꿈
- 브라우저 도구로 `file:///C:/Users/user/Downloads/spacelog-prototype.html` 열기 → `Can't interact with browser-internal or unparseable URLs` 라서 로컬 서버(`127.0.0.1:8765`)로 대신 확인
- 처음 Space 버튼 클릭이 안 된 것으로 보였음 → 내가 버튼 가장자리를 눌렀을 뿐이었고 좌표를 바꾸니 정상

### 다음 할 일
- 새 시안·캡처가 올라오면 README 규칙대로 이름을 맞춰 `docs/design/`·`docs/screen-definition/images/`에 두고 `screen-definition.md`의 ④ 칸과 기준 파일 줄(`W01_Home_v3` 등)을 확인
- 빈 상태 N1~N8, "AI 요약" 배지(이름은 개발팀 확인 중, `미정`으로 표기), 우주인 이동 오류를 화면정의서에 `이전`·`현재`로 반영
- 위 작업을 모두 마친 뒤 필요하면 코덱스 에이전트를 연결해 기존 이미지를 참고해서 2배율 이미지(행성만, 캐릭터는 2배율 요청 없음)를 새로 생성 (키우는 것이 아님, 시안과 같아 보이는지 비교 필요. 우선은 Claude Design이 만든 파일로 진행, 기본 행성은 원본 크기 1672×941)
- 이번 정의서에는 넣지 않고 다음 플랜으로 따로 올려 진행: MCP 연동 관리 페이지(팀원 제작 중), FAQ의 MCP 연동 항목, 리마인드 기능 페이지(팀원 제작 중), 모아보기 기능 페이지(사용자가 디자인 추가 예정)
- `docs/design/README.md` 4절 "번호를 당기지 않고 끝에 추가" 규칙이 팀 합의가 필요한지 확인
- 사용자가 요청하면 `git merge origin/develop`(develop보다 뒤처짐), `npm run lint`·`npm run test` 후 커밋하고 `develop`으로 PR을 만들어 `Closes #112` 연결 (`docs/` 수정이라 팀 합의 후 PR)
- 이슈 #112 (화면정의서 총 취합 기준 점검·정리) 진행 중, 보드에서 #110이 Done으로 갔는지 확인
- 새 `screen-definition.html`을 받으면 `p0-final` 문구·용어표 모아보기·리마인드·4절 표현·7절 지난 행·F-17 `붙여넣은 글` 문구를 확인하고 빠진 곳은 직접 고침
- `design.md`·`docs/spec/screens/05-add-record.md`의 "메모 칸에 링크" 문구를 링크·붙여넣은 글 별도 항목 결정에 맞게 수정
- `docs/screen-definition/screen-definition.md` 본문의 F-17·F-11 수정 곳에 `[수정]` 표시를 붙일지 7절 설명 문장을 완화할지 결정
- 개발자에게 전달: 행성은 원본 크기(2배율은 추후), svg 없음, jpg는 기본 행성만, 390 캡처 크기, 붙여넣은 글은 반려 가능, 데스크톱·웹 추천 차이
- 내일 중간 점검 회의에서 P1·P2 우선순위와 일정 논의(저장소에는 P2 정의가 없음, P1은 `docs/tasks/dev-b-web.md` B13~B15)
- `git merge origin/develop`은 develop보다 46개 커밋 뒤처져 있어 PR 전에 필요
- PR #149(`develop` 대상)는 팀 합의 전까지 머지되지 않게 팀원에게 리뷰·확인을 요청하고, 개발자 확인 사항(행성 원본 크기·svg 없음, 붙여넣은 글 반려 가능, 데스크톱·웹 추천 차이, 390 캡처 크기, 에셋 62MB 용량) 응답을 기다림 (`docs/git.md`: docs 수정은 팀 합의 후 PR, 리뷰 없이 누구나 머지 가능)
- PR #149가 머지되면 로컬 브랜치를 정리하고 #112가 닫혔는지, 보드에서 Done으로 갔는지 확인
- 위 "다음 할 일" 중 `git merge origin/develop`, `design.md`·`05-add-record.md` 문구 수정, `screen-definition.html` 반영, PR 생성은 완료됨
- 남은 결정: `screen-definition.md`가 이미지를 48장만 링크하는 문제(390·N 캡처 링크화), F-17·F-11 `[수정]` 표시와 7절 설명 문장 정리, 리마인드 화면 겹침 확인(팀원)
