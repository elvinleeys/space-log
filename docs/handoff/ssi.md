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

## 2026-11-30

### 오늘 한 일
- 11-28·11-29 기록(핸드오프·위임로그·prompt)을 새 브랜치 `shinseonyi/docs/daily-record-1129`로 옮겨 PR #158을 올렸고 사용자가 직접 머지함 (#158)
- PR #149(화면정의서 총 취합 기준 정리)가 머지된 것을 확인하고 로컬 브랜치 `screen-definition-review`·`daily-record-1128`(원격 포함)을 정리함 (#149)
- 이슈 #163(화면정의서 후속 정리와 디자인팀 담당 범위 확정) 제목·본문을 "마감"이 아닌 진행 공유 회의 기준으로 고치고 체크리스트 관리 (#163)
- `screen-definition.md`·`.html`: N1~N8 캡처 8행 링크화, F-11·F-17 `[수정]` 3곳, F-09 우주인 이동 규칙과 7절 행, F-26 새 비밀번호 항목과 로그인 방법 정리 (커밋 전, #163)
- `docs/tasks/README.md`에 '디자인 기능 전담' 표 추가: ssi·jhw 1차·2차, F-17·F-25 공동 (커밋 전, #163)
- `docs/design/design.md` 255·257줄 정정, 옛 Google 연동 정정 메모 삭제 (커밋 전)
- `docs/design/README.md` 4~7절에 `[수정]`·7절 짝, 담당 화면만 수정, 프로토타입 확인 규칙 보강 (커밋 전)
- 새 `docs/screen-definition/README.md`에 폴더 안내와 Claude Design 요청문·점검표 작성, 맨 아래 주석에 `/def` 정리할 것 7개 기록 (커밋 전)
- `.claude/skills/def/SKILL.md` 초안 작성: `/def` 하나로 준비·요청문·점검 (커밋 전)
- 시안 2개와 정의서 대조(서브에이전트 2건), Claude Design 변경 목록 대조, 캡처 재촬영 목록·새 비밀번호 요청문 정리 (대화 결과, 저장소 반영 없음)
- `docs/위임로그/ssi.md`·`docs/prompts/ssi.md`에 11-30 섹션 작성 (커밋 전)
- `/def` 첫 사용: `docs/screen-definition/README.md`에 '정의서 작업 목록' 표(W1~W26, `Claude Design` 열)와 요청문 작업 상태 A·B·C 구분 추가, `/def` 스킬 보완 (#163, #168)
- Claude Design 결과 점검 후 시안 2개 교체·캡처 12장·정의서 md/html 반영(`[수정]` 45곳), 작업 목록 W6~W13·W20 반영됨 (`9bca6b7`, #168)
- 확인 페이지 제안을 폐기하고 요청문 `[7. 수정 시안]`(이미 있으면 추가·갱신만)과 `/def check` 항목으로 대체 (`8882647`, `ab889c8`, `c90e8ab`)
- 에셋 정리 결정 W21~W23(webp만, 크기 줄이기, `thumb/`)과 개발 코드(`planetTexture` 자르기 영역) 확인, 개발자 요청대로 요청문·표·스킬 정정 (`7932a2c`, 정정은 커밋 전)
- 개발팀 확인이 필요한 W17·W18·W26을 후속 이슈 #169로 분리하고 PR #168을 draft·`Refs #163`로 변경 (#168, #169)
- Claude Design이 만든 에셋 폴더 77개(총 2.4MB) 점검 후 `docs/design/assets` webp 50개 교체·`planets/thumb/` 27개 추가, W21~W23 반영됨, 에셋 규칙·스킬 정정과 함께 커밋 (`9ba15f0`, #168)
- `docs/위임로그/ssi.md`에 에셋 점검·반영 작업 추가 (커밋 전)
- 회의용 `docs/p1-p2-decision.md`·`.html` 작성: 안 A·B·C 비교, 설문 36명 수치(응답자별 표로 재계산), MCP 구현 단계 제안, AI 추천·비추천 제언, 슬랙용 짧은 글 (`e521f6e`, #168)
- 서브에이전트 3건(PO 관점 검토, 읽는 사람 시험, PRD·설문 원본 대조)으로 결정서의 숫자·모순을 점검하고 반영 (대화 결과)
- 디자인 팀원용 `/def` 안내글 작성(좋은 점·주의할 점·스킬 없이도 가능)과 `docs/screen-definition/README.md`에 한 문장 추가 (README 문장은 커밋 전)
- 개인 기록 3개를 PR #168과 분리해 새 브랜치 `shinseonyi/docs/daily-record-1130`으로 push (`54e5b41`)
- 시연 영상 계획서 `docs/demo-video-plan.md`(길이 3안·장면표·jhw와 정할 것 7개)를 `shinseonyi/docs/demo-video-plan` 브랜치에 쓰고, 브라우저 도구 10초 시험 녹화(GIF 3프레임·435KB, 소리·mp4 없음)로 mp4가 필요함을 확인 (커밋 전, #188)
- Playwright(1440×810 녹화)와 `imageio-ffmpeg` 9.0.2로 웹 시안 장면 8개(기록 넣기·보기·검색·기록 상세·AI 분석·물어보기, 방어 3개 `?slstate=E6`·`E4`·못 찾음)에 자막·음악을 붙인 1분 52초 `demo-web-draft-v1.mp4`(5.5MB, 저장소 밖 `teamoffice/` 폴더)를 만듦 (#188)
- 시연용 수집 시나리오(교육생이 유튜브로 더 찾아본 흐름)를 PRD 타겟 기준으로 구상하고, 후보 영상 9개 자막을 확인한 뒤 수집앱 자막 코드(`apps/desktop/src/main/collect/transcript.ts`)로 질문법 영상 5,975자를 1.1초에 받아 봄 (대화 결과, #188)
- Claude Design 랜딩 시안(`SPACELOG_handoff_landing`)을 `/def check`로 점검하고 `docs/design/spacelog-landing.html`·`f27-*` 캡처 4장을 PR #221로 올려 머지 (`44de22c`, #221)
- 이슈 #194 본문을 합의된 구성(헤더 버튼 2개 + 카드 3장)으로 고치고, 남은 정의서·screen-map·tasks 행 4줄을 #163으로 옮긴 뒤 #194를 닫음 (#194, #163)
- develop을 pull(59커밋: 웹 랜딩 #226, 수집앱 설치하기 #229, 챗봇 2단계 #224)하고 로컬 `landing-page` 브랜치·임시 서버·브라우저 탭을 정리함
- `docs/위임로그/ssi.md`·`docs/prompts/ssi.md`에 오늘 작업 5개와 prompt를 추가 (커밋 전)
- 발표 자료(`Spacelog_합본.pdf` 18장)와 피그마 원본(영상 칸 `VIDEO_SLOT` 1600×860, 슬라이드 순서 저장 → 찾기 → 바로 답)을 읽고 웹 시안 장면 6개를 새로 녹화해 챕터 카드·큰 글자 자막·G1 로고 카드의 72초(`demo-v4-draft.mp4`)와 56초(`demo-v4-short.mp4`) 영상을 만듦 (저장소 밖, #188)
- 사용자가 "스토리보드가 제대로 적용이 안 됐고 수집앱 파트가 빠졌다"고 지적해, 합의 시나리오를 한 기록을 따라가는 v5(약 65초), 수집앱 4컷 촬영 가이드, v3 장면별 현재 상태 표로 다시 정리 (대화 결과, #188)
- 수집앱을 `npm install`, Electron 45.5.0 설치, 빌드해 배포 웹 주소(`SPACELOG_WEB_URL`)로 실행하고, 사용자가 직접 로그인한 뒤 진짜 마우스로 링크를 우주인에게 끌어다 놓으면 저장 창이 뜨는 것을 확인 (#188)
- 대화에 들어온 테스트 계정 정보를 입력 기록(`~/.claude/history.jsonl`)과 세션 기록에서 같은 길이의 `X`로 덮어써 지우고, 확인용 캡처에 찍힌 개인 화면 파일을 삭제함
- develop을 다시 pull(`8850124`, 수집앱 G1 로고 #240 포함)하고 로고가 새 빌드에서만 보인다고 안내함
- 다른 작업이 진행 중인 작업 폴더를 건드리지 않으려고, 개인 기록은 별도 워크트리(`../space-log-records`)의 `shinseonyi/docs/daily-record-1130` 브랜치에서 정리 (앞의 위임로그·prompt 추가분은 `bfa37c2`로 커밋했고 이번 추가분은 커밋 전)
- 개인 기록 `daily-record-1130`을 `d9e2364`로 커밋·푸시하고 임시 워크트리를 지움 (`d9e2364`)
- 로컬 `prd-update`(11-27 커밋 `54d780d`)를 삭제하고, 열려 있던 내 PR #168을 보존 브랜치(`1e075f9`)와 함께 닫은 뒤 #163에 한 줄 남김 (#168, #163)
- `/daily`로 오후 이후 위임로그 2개·prompt·인수인계를 다시 갱신 (커밋 전)

### 막힌 곳
- "AI 요약" 배지는 프로토타입에 없고 이름·위치가 개발팀 확인 전 → 아침 회의에서 개발팀 확인 필요, 확인 전에는 정의서·시안에 반영하지 않음
- `메모에 옮기기`로 붙은 AI 글과 사용자 글이 메모에서 구분되지 않고 '다시 분석' 글자 수 계산이 틀어짐 (`docs/spec/screens/07-record-detail.md:34`) → 개발자에게 구분 가능 여부 질문(DB 구조는 디자인 쪽이 정하지 않음)
- 새 Claude Design 프로토타입(지우기 빨간 버튼, 그룹 창 썸네일, 바로 보러가기)이 저장소에 없어 정의서 남은 항목 반영과 캡처 재촬영 대기 → Claude Design 사용량 복구 후 내보내기 필요 → 해결: Claude Design이 시안·캡처를 내보내 시안 두 개 교체와 캡처 12장을 반영함 (커밋 `9bca6b7`)
- 새 비밀번호 화면 시안 없음 (`docs/spec/screens/02-login.md:27`) → ssi가 Claude Design으로 시안 제작 필요(요청문 있음) → 해결: Claude Design이 로그인 시안에 B6·B7을 만들어 시안 교체, 정의서 F-26 문구 정리 (커밋 `9bca6b7`)
- 시연 영상·발표 최종 마감일 미확인(2차 현황 공유는 11-30 저녁 10시) → 아침 회의에서 확인 필요
- 디자인 QA 담당 미정 (`docs/tasks/README.md` '디자인 기능 전담') → 회의에서 결정 필요
- 토스트 기준이 갈림: `docs/design/design.md:196`은 아래 76px·2.4초, `docs/design/design.md:219`는 기간 선택창 아래 → 어느 쪽이 기준인지 결정 필요 → 해결: 토스트를 세 가지(짧은 알림·버튼이 있는 알림·기간 안내)로 나눠 정의서 0-4·0-8에 반영, `넣기 취소` 동작만 #169(W26)로 남김
- 로고 G1이 시안·`design.md:265`(글자 `SPACELOG`)에 반영되지 않음 → jhw가 시안에 적용, 개발자 확인 필요
- 에셋 원본 62MB 전달 방식: `apps/web`에 `public/` 폴더가 없고 포맷·위치 미정 → 아침 회의에서 개발자 확인 필요 → 해결: 개발 코드가 이미 webp를 `apps/web/public/space`로 복사해 쓰는 것을 확인(PR #164), webp 통일·크기 줄이기·`thumb/` 폴더는 작업 목록 W21~W23으로 진행(#163)
- MCP 인증 방식·서버 위치 미결 (`docs/open-questions.md:32`) → jhw 담당, 개발팀 결정 필요
- `넣기 취소` 시 서버 기록 삭제 여부가 시안·정의서에 미정 (정의서 F-17, 작업 목록 W26) → 개발팀 확인 필요 (#169)
- 기본 행성을 512px로 미리 자르면 `apps/web/src/widgets/space-view/lib/engine.ts`의 `planetTexture` 자르기를 없앨 수 있는지 미확인 → 개발자 확인 필요 (#163)
- 에셋 요청문(W21~W23) 정정이 커밋 전이라 `/def ask`의 `[참고 파일]` 커밋 주소를 쓸 수 없음 → 정정 커밋·push 후 요청문 재생성 → 해결: 요청문은 이미 Claude Design에 전달돼 에셋이 도착했고, 정정은 커밋 `9ba15f0`으로 push함
- P1·P2를 A·B·C 중 어느 안으로 나눌지 미정 (`docs/p1-p2-decision.md` 2절) → 회의에서 결정 필요
- PRD 설문 판단 기준 `__%` 3칸(리마인드·연결·저장)이 비어 있음 (`docs/PRD.md` '설문 결과 판단 기준') → 회의에서 기준값 결정 필요
- MCP를 1단계(내 기록 찾기, 읽기 전용)까지만 P1로 해도 되는지, 12/1 오전 10시 업로드 마감 전 구현 가능한지 미확인 (`docs/spec/features/f10-mcp.md`) → 개발자 확인 필요
- 수집앱을 이 컴퓨터에서 실행할 수 없음: `node_modules/electron/package.json`이 없고 `apps/desktop/out`도 없으며 서버 설정은 `.env.example`뿐 → `npm install`과 웹 서버·테스트 계정 설정 필요, 또는 영섭님 환경 녹화본 받기 (#188) → 해결: `npm install`·Electron 설치·빌드로 이 컴퓨터에서 앱이 실행되고 사용자가 로그인함(저장 성공·말풍선 장면은 사용자가 직접 촬영)
- `npm run test`가 `Error: Cannot find package 'lucide-react' imported from apps/web/src/entities/record/ui/RecordRow.tsx` (apps/web/src/app/api/chat/route.test.ts)로 1파일 실패, 변경 전 develop도 같음 → 루트에서 `npm install` 필요
- 랜딩 캡처가 PC 864×540·모바일 250×540으로 줄어 있음(규칙은 폭 1440·390) → `docs/design/screen-map.md`에 실제 크기를 적거나 재촬영 (#163으로 이관)
- 랜딩의 "AI가 분류 추천을 해줘요" 문구와 소문자 `spacelog` 로고 표기가 정의서·#169(W18)와 맞는지 미확인(#232가 랜딩 명세의 확인 필요 항목을 지운 내용은 읽지 않음) → 정의서 F-27 작성 때 확인 (#163)
- 시안 물어보기에 정해진 질문 밖 글을 넣으면 `[bundle] Uncaught TypeError: {(intermediate value)...}[key] is not a function` (docs/design/spacelog-prototype.html) → Claude Design에 수정 요청할지 결정 필요 (영상은 `어디 있었지` 질문으로 피함)
- 시연 영상의 수집앱 장면(약 24초)과 랜딩 장면 소스 미정 → 앱 실행 시험 또는 영섭님 녹화본, 랜딩은 현재 시안으로 녹화 가능 (#188)
- 음원 `spacelog-music.mp3`의 출처 표기 조건과 유튜브 영상 이용 허락을 확인하지 못함 → 사용자·jhw가 확인 필요 (#188)
- 수집앱 장면을 자동으로 녹화하지 못함: 화면 배율 200%(물리 2880×1800)이고 읽고 있던 VS Code가 배경 창 위로 올라와 개인 화면이 찍힐 위험이 있어 중단 → 사용자가 직접 촬영하기로 함, 촬영본 경로 필요 (#188)
- 수집앱의 저장 성공 말풍선(`받았어요` → `저장했어요`)과 `지원하지 않는 파일` 안내 말풍선을 실제로 확인하지 못함 → 사용자가 촬영하면서 확인 (#188)
- 작업 폴더에 내가 만들지 않은 변경(`apps/web/src/app/globals.css` 수정, `apps/web/src/widgets/landing-intro/` 등 새 폴더)이 있어 이 폴더에서는 브랜치를 바꾸지 않음 → 누구의 작업인지 사용자 확인 필요
- 테스트 계정 비밀번호가 대화에 한 번 들어감 → 계정을 준 사용자가 비밀번호를 바꾸는 것을 권장
- 영상 자막 문구·길이(약 65초)·스토리를 jhw와 확정하지 못함 → 발표 담당 jhw 확인 필요 (#188)
- v5 구성에 `AI 분석하기` 성공 장면(약 8초)을 추가할지 미정 → 사용자 결정 필요 (#188)
- PR #168을 닫아 develop에 `/def` 스킬과 `docs/screen-definition/README.md`가 없음 → jhw에게 `/def`를 안내하려면 `shinseonyi/docs/screen-definition-followup` 브랜치를 받게 하거나 PR을 다시 열어야 함 (#168, #163)

### 실패한 접근
- 한글을 파이썬 표준입력으로 넘겨 6절 행을 치환 → `AssertionError: ('docs/screen-definition/screen-definition.md', ..., 0)` 한글이 깨져 문자열을 못 찾음 (scratchpad/fix_login_method.py:4), 스크립트 파일로 저장해 다시 실행
- 7절 행 끝을 `\n`으로 맞춰 치환 → 같은 `AssertionError`, md가 CRLF라 줄바꿈이 달랐음 (scratchpad/fix_login_method.py:4), 줄바꿈을 감지해 치환
- 이슈 #163 항목 추가를 없는 스크립트로 실행 → `[Errno 2] No such file or directory` (scratchpad/add_item.py), 스크립트를 먼저 만든 뒤 재실행
- "AI 요약" 배지를 시안에 있는 것처럼 설명 → 프로토타입 전체에서 0건이라 정정, 정의서 표기 보류
- "11월 30일 아침이 마감"으로 플랜 작성 → 사용자가 진행 공유 회의라고 정정해 플랜·이슈 수정
- 팀원 GitHub ID를 물어 이슈에 적으려 함 → 사용자가 거절, 문서 규칙대로 `ssi`·`jhw` 표기
- README에 Claude Design 요청문 94줄 추가 → 너무 길어 `docs/screen-definition/README.md`로 이동
- 사용자용 확인 페이지(`spacelog-check.html`)를 만들어 제안 → 사용자가 원한 건 바뀐 화면만 모아 보는 수정 시안이라 의도와 달라 폐기, 로컬 사본·제외 설정·규칙 삭제
- 붙여넣은 개발자 요청을 Claude Design 제안으로 오해하고 "미리 자르면 코드와 충돌"이라고 판단 → 사용자가 "개발자분은 더 줄여달라고 하셨는데"라고 정정해 요청문·표·스킬을 개발자 요청대로 되돌림
- 파이썬 `-I`로 한글 출력 확인 → `-I`가 `PYTHONIOENCODING`을 무시해 한글이 깨짐, `python -I -X utf8`로 해결
- 결정서 연결 수치를 "기준선 50%와 3명 차이", "개별 응답은 저장소에 없음"으로 적음 → 검증에서 틀림, 50%는 18명이라 연결 16명과 2명 차이, 응답자별 표가 `survey/survey results/survey-result-2400.md` 5-4절에 있어 재계산하고 결정서를 고침
- HTML 본문 교체를 셸 한 줄 heredoc으로 실행 → `/usr/bin/bash: -c: line 1: unexpected EOF while looking for matching `''` (bash 명령 한 줄), 본문 파일(`scratchpad/body.html`)이 만들어지지 않아 Write 도구로 파일을 쓰고 스크립트 파일로 합침
- 확인 페이지 삭제 스크립트 안전 검사 → `AssertionError: section range` (scratchpad/remove_view_screen.py:46) 검사 조건이 너무 엄격해 완화 후 재실행(실패한 실행은 아무것도 쓰지 않음)
- 브라우저 확장으로 10초 GIF 시험 → 3프레임·435KB로 끊기고 소리·mp4가 없어(`test-10sec.gif`) 시연 영상에 부적합, Playwright 녹화와 ffmpeg로 전환
- 녹화 스크립트에서 `바로 보기` 버튼을 찾음 → `playwright._impl._errors.TimeoutError: Locator.bounding_box: Timeout 30000ms exceeded.` 실제 이름이 `바로 보러가기`여서 고침 (scratchpad/vidtest/rec_all.py)
- 마우스 커서를 `add_init_script`로 넣음 → 영상에 커서가 안 보임(원인은 시안이 로드 뒤 문서를 다시 쓰는 것으로 추정), 로드 뒤 `page.evaluate`로 넣도록 변경 (scratchpad/vidtest/rec_test.py)
- 시안 챗봇에 정해진 질문 밖 글을 입력 → `[bundle] Uncaught TypeError: {(intermediate value)(intermediate value)…}[key] is not a function`으로 멈춤 (docs/design/spacelog-prototype.html), `찾아·어디·있었`이 들어간 질문만 사용
- 시안 파일에서 오류 문구를 글자 검색(grep) → 0건, 시안이 압축 묶음(`__bundler/manifest`)이라 압축을 풀어 검색 (scratchpad/vid/unpack.py)
- 시험 스크립트의 `page.evaluate`에 줄바꿈이 든 문자열 → `playwright._impl._errors.Error: Page.evaluate: SyntaxError: Invalid or unexpected token`, 파이썬 `\n`이 자바스크립트 줄바꿈이 돼서 그 줄을 통째로 다시 씀 (scratchpad/vidtest/probe_land.py:12)
- `python -I`로 유튜브 메타데이터 출력 → `'cp949' codec can't encode character '\U0001f4dd' in position 26: illegal multibyte sequence`, `-I`가 인코딩 설정을 무시해 `sys.stdout.reconfigure(encoding="utf-8")`로 해결 (scratchpad/vid/yt_check.py)
- "푸시해줘"의 대상을 추측해 `prd-update`를 원격에 올림 → 사용자가 "prd 업데이트 푸시왜해"라고 지적해 원격 브랜치를 삭제(로컬 커밋 유지)
- PR #221 설명 끝 안내 링크를 `https://claude.ai/code`로 적음 → 규정 주소 `https://claude.com/claude-code`로 수정 (gh pr edit)
- 랜딩 시안에 "서비스 소개 모달"이 없어 구성이 다르다고 보고 → 사용자가 합의 후 바꾼 구성이라고 정정, 이슈 본문을 합의된 구성으로 고침
- 링크 카드를 `SetCursorPos`로 끌어다 놓음 → 브라우저가 드래그가 아니라 클릭으로 처리해 배경 창이 유튜브 페이지로 이동, `mouse_event` 절대 좌표 이동으로 바꾸고 클릭 이동을 막아 해결 (scratchpad/vidtest/app_beats.py)
- 앱 창 맨 위 고정을 `SetWindowPos(hwnd, -1, ...)`로 호출 → 적용되지 않고 `topmost=False`가 유지됨, `argtypes`를 지정하고 `wintypes.HWND(-1)`로 넘기자 적용됨 (scratchpad/vidtest/topmost.py)
- 전체 화면 배경 창을 일반 창으로 띄워 화면 녹화 → 읽고 있던 VS Code 창이 위로 올라와 확인용 캡처에 개인 화면이 찍힘, 그 파일을 바로 지우고 맨 위 고정·자동 종료로 바꾸다 중단 (scratchpad/vidtest/backdrop.py)
- 화면 배율 200%를 모르고 1440×900만 캡처 → 화면 왼쪽 위 일부만 찍혀 `-video_size 2880x1800`으로 바꿈 (scratchpad/vidtest/app_beats.py)
- 장면 녹화 스크립트에서 대기 시간을 `click_loc(pg, ..., 5200)`으로 호출 → 단위가 초라서 5,200초를 기다리며 `Command did not complete within its 600s timeout`, 5.2로 고침 (scratchpad/vidtest/rec_v4.py)
- 수집앱을 디버그 포트를 붙여 띄움 → 몇 초 만에 종료돼 `playwright._impl._errors.Error: BrowserType.connect_over_cdp: connect ECONNREFUSED 127.0.0.1:9333`, 원인은 확인하지 못했고 포트 없이 직접 띄우면 30초 이상 유지됨 (scratchpad/vidtest/probe_app_real.py)
- 영상의 "못 찾음" 질문을 `UX 아티클 어디 있었지`로 녹화 → 발표 자료 9장이 `UX 아티클 링크`를 예시 기록으로 보여 줘 모순이라 `점심 메뉴 기록 어디 있었지`로 바꿔 다시 녹화 (scratchpad/vidtest/rec_v4.py)
- 합의한 시나리오 대신 기능 모음 영상(v4)을 만듦 → 사용자가 "스토리보드가 제대로 적용이 하나도 안됐어"라고 지적, 한 기록을 따라가는 v5로 다시 정리 (scratchpad/vidtest/assemble_v4.py)
- 인수인계의 기존 줄 `(커밋 전)`을 `(bfa37c2)`로 고침 → "기존 내용은 수정하지 않는다" 규칙 위반이라 원래대로 되돌리고 새 줄로 적음 (docs/handoff/ssi.md)

### 다음 할 일
- 아침 회의에서 개발자에게 확인: 에셋 원본 전달, MCP 인증·서버 위치, "AI 요약" 배지·메모 구분, 로고 G1 시안 적용, 디자인 QA 담당, 시연·발표 마감일
- Claude Design 사용량 복구 후 `docs/screen-definition/README.md` 요청문으로 남은 정의서 항목(지우기 빨간 버튼, 그룹 창 썸네일, 메모 안내 문구, 바로 보러가기, 3절 body 칸)과 재촬영 캡처 요청
- 새 비밀번호 화면 시안을 Claude Design으로 만들고 정의서 F-26의 "시안은 아직 없음" 문구 고치기
- `/def`를 써 보며 이상한 점을 `docs/screen-definition/README.md` 맨 아래 주석에 정리
- 커밋 전 변경 파일을 `npm run lint`·`npm run test` 후 커밋하고 develop으로 PR(`Closes #163`), `.claude/skills/def/`는 별도 PR로 나눌지 결정
- 11-30 저녁 10시 발표·시연 영상 2차 현황 공유 준비(시연 영상 대본 초안과 일정)
- 회의 뒤 PRD P0·P1·P2 갱신(로컬 `prd-update` 브랜치)과 QA 계획 작성
- `design.md` 9절의 화면정의서와 겹치는 줄 줄이기는 별도 이슈로 나눌지 결정
- 이슈 #163 진행 중(나에게 할당된 열린 이슈)
- 에셋 정정(`docs/screen-definition/README.md`, `.claude/skills/def/SKILL.md`)을 PR #168에 커밋·push한 뒤 `/def ask`로 W21~W23 에셋 요청문을 만들어 Claude Design에 전달
- 이슈 #163에 에셋 댓글, #169에 W17·W18·W26 댓글을 붙임(문안은 대화에 있음)
- 회의 전 PRD 업데이트 기준 자료 정리(P0·P1·P2 기준, 설문 `__%` 빈칸, 개발 현황 A 10/12·B 5/18)
- 개인 기록(`docs/위임로그/ssi.md`, `docs/prompts/ssi.md`, `docs/handoff/ssi.md`)은 PR #168과 분리해 별도 PR로 올림
- PR #168은 `/def`를 써 본 뒤 팀 합의 후 draft 해제, 남은 개발팀 확인 항목(#169)이 풀리면 `Closes`로 변경
- 이슈 #163에 개발자용 댓글: 줄인 webp 적용 확인 후 옛 png·jpg·큰 webp 제거, 기본 행성 `planetTexture` 자르기 제거 가능 여부 확인 요청 (앞의 에셋 정정 커밋·`/def ask` 항목은 `9ba15f0`으로 끝남)
- 나머지 에셋 69장(샘플 8장만 눈으로 확인)을 필요하면 추가로 확인
- 회의 결과(P1·P2 안, 설문 기준값, MCP 범위)를 받아 `docs/PRD.md` 5절 표·5-2~5-4 제목·6절 핵심 흐름·판단 기준 표, `docs/tasks/dev-b-web.md`, `docs/decisions.md`에 반영 (로컬 `prd-update` 브랜치)
- 개인 기록 브랜치 `shinseonyi/docs/daily-record-1130`을 develop으로 PR 올리기 (이전 항목의 "별도 PR로 올림"은 push까지만 끝남)
- `docs/screen-definition/README.md`의 `/def는 필수가 아닙니다` 한 문장을 PR #168에 커밋·push
- 디자인 팀원(jhw)에게 `/def` 안내글 전달(스킬은 PR #168 브랜치에 있어 develop에 합쳐지기 전에는 그 브랜치를 받아야 씀)
- 랜딩 후속(#163으로 이관): 정의서 F-27 항목·F-26 흐름·7절 행, `docs/design/screen-map.md` F-27 행과 캡처 실제 크기, `docs/tasks/README.md` F-27 행, PR #168 머지 뒤 "두 개 시안" 표현 확인
- 개발팀이 구현한 웹 랜딩(#226)·설치하기(#229)·챗봇 2단계(#224)와 `docs/spec/screens/12-landing.md`를 읽고 정의서 F-20·F-21·F-27이 현재 구현과 맞는지 확인
- 시연 영상(#188): 수집앱 장면 소스 정하기(`npm install` 후 `npm run dev -w apps/desktop` 시험 또는 영섭님 녹화본), 랜딩 장면 녹화, 자막 문구·음악 사용 여부를 jhw와 확정해 `demo-web-draft-v1.mp4`를 최종본으로 갱신하고 `docs/demo-video-plan.md` 반영·커밋
- 오늘 위임로그·prompt·인계를 `shinseonyi/docs/daily-record-1130`에 커밋(이 브랜치가 develop보다 뒤처져 있어 PR 전에 최신 develop을 반영)
- #194는 닫았고 나에게 할당된 열린 이슈는 #188·#169·#163, 머지 대기 PR은 #168(draft)
- 사용자가 수집앱 4컷(링크 저장·문장 붙여넣기(선택)·메모·지원 안 되는 파일 안내)을 직접 촬영해 파일 경로를 알려 주면, 자르고 이어 붙여 1.5배속·자막·챕터 카드·음악을 넣은 시연 영상 최종본 만들기 (#188)
- 스토리보드 v5(링크 저장 → 메모 → 정리 → 찾기 → 안전망, 약 65초)로 웹 시안 장면을 `scratchpad/vidtest/rec_v4.py` 기반으로 다시 녹화하고 `AI 분석하기` 8초 추가 여부를 정하기 (#188)
- 촬영이 끝나면 수집앱으로 저장한 테스트 기록을 웹에서 지우고, 테스트 계정 비밀번호를 바꾸기 (사용자)
- 시연 영상 자막·길이·위치(피그마 `07 시연` 칸 1600×860)를 jhw와 확정하고 `docs/demo-video-plan.md`에 반영·커밋 (#188)
- 임시 워크트리 `../space-log-records`는 개인 기록을 커밋·push한 뒤 `git worktree remove`로 지우기
- 이번 `/daily` 추가분(위임로그 2개·prompt·인수인계)을 커밋·push할지 정하고, 푸시 뒤 임시 워크트리 `../space-log-records`를 `git worktree remove`로 지우기
- PR #168은 닫음: 다시 열려면 `shinseonyi/docs/screen-definition-followup`에서 PR을 열기(develop과 충돌 없음 확인), 열린 PR은 jhw의 #254뿐
- `docs/demo-video-plan.md`(시연 영상 계획서, 미커밋)를 올릴지 정하기 (#188)
- 작업 폴더에 있는 내가 만들지 않은 변경(`apps/web/src/app/globals.css`, `landing/intro/` 등)의 주인 확인

## 2026-12-01

### 오늘 한 일
- 영상 작업을 개인 포크 `space-log-video`(`video/work`)와 피그마 복제본 `spacelog-video`로 옮기고, 영상 제작 방식을 피그마 내보내기에서 HTML 프레임 캡처(`scratchpad/vidtest/motion/b.html`)로 전환
- 영상 스토리를 기능별 나열에서 한 사람이 쓰는 이야기(흩어진 기록 → 설문 → 저장 → AI 정리 → 찾기 → 안 읽을 그룹 → MCP)로 재구성하고, 설문 숫자(31/36, 16·12·3명, 28=16+12)를 `survey/survey results/survey-result-2400.md`와 대조해 일치 확인
- 모션 영상 제작: 카드 벽(직접 그린 아이콘·가상 제목), 설문(Figma 시안의 세리프 숫자·막대), 큰 창 슬라이드, 합성 효과음, Pretendard 600/400, 음악 볼륨 −30.7dB → −18.9dB로 상향
- 웹용 수집앱 시안 `docs/design/test-app.html` 추가(메뉴·클립보드 붙여넣기·메모·화면 캡처·끌어다 놓기·저장 말풍선)와 용어 표 화면 캡처 장면 촬영 (#293)
- 웹 시안 장면 촬영(`AI 추천`→`생각 조각`, `AI 분석하기`, 전체·검색 `영상`·챗봇·`기록으로 저장`·챗봇 설정)과 MCP 영상 18.8초 편집(Claude 사이드바 흐림, `개인 메모` 안내 문장 확대·다홍 테두리)
- 최종 `demo-story2-draft6.mp4`(81.4초, 7.9MB, 저장소 밖 `teamoffice/`) 완성, 마무리 문구 `쌓일수록 커지던 고민, 이제 한 곳에서 풀어요.`
- `docs/design/video/`(제작 스크립트 12개와 `movie.md`)·`docs/design/test-app.html`·`docs/위임로그/신선이.md`를 커밋 3개로 푸시해 PR #293 생성 (#293)
- 로컬 `develop`을 `origin/develop`(`465c070`)까지 최신으로 맞춤 (브랜치 이동 없이)

### 막힌 곳
- PR #293은 `docs/` 수정이라 팀 합의 후 머지해야 함 → 팀 확인
- 제출서 3번 `시연 영상: ___`이 비어 있음(제출 12/1 10:00) → 영상 업로드 링크 필요
- 영상 속 수집앱 장면은 `test-app.html`을 촬영한 시안인데 새 구성에는 시안 표시가 없음 → 발표에서 말로 밝힐지 라벨을 넣을지 결정
- 음악 `docs/design/video/music.mp3`(저장소에는 안 올라감)의 출처·사용 허락을 확인하지 못함 → 출처 확인 또는 다른 음원 결정
- 작업 폴더의 `video/`(영상 원본, MCP 원본에 대화 제목·계정 이름이 보임)가 untracked이고 `.gitignore`에 없음 → 삭제·무시 규칙·보관 위치 결정
- 작업 폴더의 `제출서.md` 변경은 내가 한 것이 아님 → 작성자 확인 후 커밋 또는 되돌리기

### 실패한 접근
- 피그마 모션으로 영상 내보내기 시도 → 복제본의 `get_motion_context`가 `timelineDurationMs: null`이고 폰트 목록에 Pretendard가 없어(`count: 0`) 접고 HTML 프레임 캡처로 전환 (scratchpad/vidtest/motion/b.html)
- 설문을 점 36개 켜기·카메라 이동으로 제작 → "지금은 너무 AI 티가 나서 아쉬워"라는 지적으로 Figma 시안 방식(세리프 숫자·막대 세 줄)으로 교체 (scratchpad/vidtest/motion/b_backup_dots.html)
- MCP 영상 경로를 한글 그대로 파이썬에서 ffmpeg에 넘김 → `Error opening input: Illegal byte sequence`, bash `cp`로 영문 이름 `mcp_source.mp4`에 복사해 해결 (scratchpad/vidtest/motion/build_panels.py)
- 프레임을 JPEG로 저장하며 높이 473(홀수)에 `pad` 사용 → `Task finished with error code: -22 (Invalid argument)`, 472와 `setsar=1`로 해결 (scratchpad/vidtest/motion/prep_vframes.py)
- 수집앱 시안 첫 촬영에서 드래그를 글 바깥에서 시작 → 글이 선택되지 않아 예시 글(`SAMPLE`)이 저장 창에 들어감, 글 안에서 시작하도록 고쳐 99글자 선택·복사 확인 (scratchpad/app/rec_app.py)
- MCP 원본 `mcp 연동 영상.mp4`가 Downloads에서 사라져 `ls | grep mcp` 0건 → 촬영 대기 카드로 두고 진행하다 사용자가 알려 준 `space-log/video/`에서 복사해 반영 (scratchpad/vidtest/motion/build_panels.py)
- 촬영본에 붙던 라벨 `실제 앱 화면`이 시안 촬영과 맞지 않음 → `수집앱 시안`으로 고쳤다가 새 구성에서는 라벨을 뺌 (scratchpad/vidtest/assemble_story1.py)

### 다음 할 일
- PR #293(내가 머지 대기 중인 PR)을 팀 합의 후 머지하고, 머지되면 `docs/design/README.md` 파일 표에 `test-app.html` 한 줄 추가
- 영상 `demo-story2-draft6.mp4`를 jhw와 자막·길이 확인한 뒤 업로드하고 제출서 3번 링크 채우기(제출 12/1 10:00)
- 음악 출처·사용 허락을 확인하고, 바꾸면 `scratchpad/vidtest/motion`에서 다시 렌더링(약 4분)
- 영상 속 수집앱 장면이 시안 촬영임을 밝히는 방법(발표 멘트 또는 라벨)을 정해 반영
- 포크 `space-log-video`의 `video/story1/`(모션 스크립트·효과음·Fraunces 글꼴)을 어디에 보관할지 정하기(저장소에는 안 올라감)
- `video/` 폴더 정리(삭제 또는 `.gitignore`)와 `제출서.md` 변경 주인 확인
