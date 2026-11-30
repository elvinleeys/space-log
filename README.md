# space-log

<p align="center">
  <img src="docs/design/logo/spacelog-logo@4x.png" alt="Spacelog" width="320" />
</p>

흩어진 기록을 한곳에 쉽게 저장하고, 필요할 때 쉽게 찾게 해 주는 개인 기록 서비스입니다.

| 구성 | 하는 일 |
| --- | --- |
| 웹 | 저장하고, 우주와 목록으로 보고, 검색하고, AI로 정리합니다 |
| 수집앱 (데스크톱) | 바탕화면의 우주인에게 끌어다 놓아 저장합니다 |
| 가공 서버 | 저장한 기록에서 글자를 뽑아 내용으로 찾을 수 있게 만듭니다 |

- 웹: https://web-ten-delta-98.vercel.app
- 수집앱 받기: [Mac (Apple 칩)](https://github.com/elvinleeys/space-log/releases/latest/download/Spacelog-mac-apple-silicon.dmg) · [Mac (인텔)](https://github.com/elvinleeys/space-log/releases/latest/download/Spacelog-mac-intel.dmg) · [Windows](https://github.com/elvinleeys/space-log/releases/latest/download/Spacelog-windows-setup.exe)

## 기능

웹 화면 그림은 화면정의서(`docs/screen-definition/`)의 시안 캡처이고, 노란 번호는 화면정의서의 설명 번호입니다. 수집앱 그림은 실제 앱 화면을 예시 데이터로 찍어 같은 방식으로 표시했습니다.

### 1. 저장하기

**웹: 기록 넣기**

<img src="docs/screen-definition/images/f17-add-1.jpg" alt="기록 넣기 창" width="640" />

파일을 끌어다 놓거나, 복사한 파일·링크·글을 붙여 넣습니다. 파일 없이 메모만 넣을 수도 있습니다.

- 넣을 수 있는 파일: PDF, 이미지(jpg, png, svg), 텍스트(txt, md, csv), HTML. 파일 하나에 10MB까지
- 링크와 영상은 주소만 저장하고, 원문 글과 영상 자체는 저장하지 않습니다

**수집앱: 우주인에게 건네기**

<img src="apps/desktop/images/desktop-menu.jpg" alt="수집앱의 우주인과 메뉴" width="640" />

화면 구석에 떠 있는 우주인(①)에게 보던 것을 그대로 건넵니다. 창을 바꾸지 않아도 됩니다. 우주인을 누르면 메뉴(②)가 열립니다.

| 방법 | 저장되는 것 |
| --- | --- |
| 끌어다 놓기 | 브라우저의 링크, 웹페이지의 이미지, 바탕화면의 파일 |
| 복사한 글 붙여넣기 | 마음에 든 문장을 요약 없이 그대로 (하이라이트) |
| 화면 캡처 | 화면에서 고른 부분 |
| 메모 | 떠오른 생각 |
| 유튜브 링크 | 주소와 함께 자막 내용까지 읽어 두어, 영상 속 내용으로 찾을 수 있습니다 |

<img src="apps/desktop/images/desktop-save.jpg" alt="수집앱의 저장 창과 말풍선" width="640" />

저장할 때 그룹을 고르거나(①) 새로 만들 수 있고(②), 고르지 않으면 '분류 안 된 기록'에 들어갑니다. 저장 결과는 우주인 옆 말풍선(③)으로 알려 줍니다.

### 2. 모아 보기

**List: 목록으로 보기**

<img src="docs/screen-definition/images/f01-list.jpg" alt="List 보기" width="640" />

전체 보기와 그룹별 보기를 오갑니다. 기간(오늘, 이번 주, 이번 달, 직접 지정)으로 좁혀 볼 수 있습니다.

- 그룹: 이름, 색 7가지, 모양 5가지로 만들고 고치고 합치고 지웁니다
- 여러 기록을 체크해 한 번에 그룹을 옮기거나 지웁니다
- 분류 안 된 기록은 카드의 그룹 버튼으로 바로 옮깁니다 (빠른 분류)

**Space: 우주로 보기**

<img src="docs/screen-definition/images/f01-space.jpg" alt="Space 보기" width="640" />

그룹은 행성으로, '분류 안 된 기록'은 성운으로 떠 있습니다. 방향키로 우주인을 움직여 그룹에 다가가고, 행성을 누르면 그 그룹의 기록이 열립니다.

### 3. 다시 찾기

**물어보기: 내 기록 안에서 답하는 AI 챗봇**

<img src="docs/screen-definition/images/f20-answer.jpg" alt="물어보기 챗봇의 답과 출처 기록" width="640" />

질문하면 내 기록에서 찾은 내용으로 답하고, 근거가 된 기록을 출처 카드로 보여 줍니다. 단어가 달라도 뜻이 가까운 기록을 찾습니다.

- 자주 묻는 질문(FAQ)과 대화 목록이 있어, 이전 대화를 이어 볼 수 있습니다
- 답을 '기록으로 저장'해 두거나, 긴 답은 새 창으로 볼 수 있습니다
- 맞는 기록이 없으면 찾지 못했다고 답합니다
- 챗봇 설정에서 '챗봇이 읽지 않을 그룹'을 고를 수 있습니다

**검색과 함께 볼 만한 기록**

- 검색: 제목, 출처, 메모로 찾습니다
- 함께 볼 만한 기록: 기록 상세에서 내용이 비슷한 기록을 보여 줍니다. 저장할 때 기록의 글자를 뽑아 색인을 만들어 두어서, 단어가 달라도 뜻이 가까운 기록이 나옵니다

### 4. AI로 정리하기

<img src="docs/screen-definition/images/f14-result.jpg" alt="기록 상세의 AI 분석" width="640" />

| 기능 | 내용 |
| --- | --- |
| AI 분석 | 기록 상세에서 누르면 핵심 1줄과 요약 3개를 만듭니다. 요약은 메모로 옮길 수 있습니다. 수집앱으로 넣은 유튜브 영상은 자막으로 분석합니다 |
| AI 그룹 추천 | '분류 안 된 기록'에 있는 기록에 어울리는 그룹을 추천합니다. 옮기는 것은 사용자가 정합니다 |

AI는 필요할 때만 씁니다. 저장할 때 자동으로 요약하지 않고, 사용자가 누를 때 분석합니다.

### 5. 계정

- 이메일 또는 Google로 로그인합니다
- 이메일 계정에 Google 계정을 연동하거나 해제할 수 있습니다
- 수집앱은 브라우저에서 한 번 로그인하면 연결됩니다
- 수집앱 설치 파일은 첫 화면(랜딩)의 '수집앱 설치하기'나 로그인 뒤 설정에서 받습니다

### 준비 중

| 기능 | 상태 |
| --- | --- |
| AI 연결 (Claude에서 내 기록 찾기·저장) | 화면만 있고 실제 연결은 아직 없습니다 |

## 시스템 아키텍처

(작성 예정)

## 기술 스택

(작성 예정)

## AI 사용 지도

### 스킬 (`.claude/skills/`)

| 부분 | 만든 도구 | 쓴 프롬프트/스킬 | 사람이 결정한 것 |
| --- | --- | --- | --- |
| 완료 기능 기록 | Claude Code | `/readme` | 오늘 feat 커밋만 `docs/readme/<본인>.md`에 기록 |
| 위임로그 | Claude Code | `/log` | 기록 양식: 목표·프롬프트·결과·검증·수정·배운점 |
| 인수인계 | Claude Code | `/handoff` | 오늘 한 일·막힌 곳·다음 할 일로 정리 |
| prompt 기록 | Claude Code | `/prompt` | 보낸 prompt 원문을 날짜별로 기록 |
| 하루 마무리 | Claude Code | `/daily` | 4개 스킬을 순서대로 한 번에 실행 (`/readme` → `/log` → `/handoff` → `/prompt`) |
| 팀원 이슈 발행 | Claude Code | `/issue` | 매핑된 팀원 1명을 담당자로 지정, 보드 칸 미지정 시 Backlog, 발행 전 확인 |

### 훅 (`.claude/hooks/`)

| 부분 | 실행 시점 | 훅 파일 | 사람이 결정한 것 |
| --- | --- | --- | --- |
| .env 유출 차단 | PreToolUse (Bash·PowerShell) | `block-env.mjs` | `git add·commit·push`에 `.env` 계열이 있으면 차단, `.env.example`만 허용 |
| 자동 포맷 | PostToolUse (Write·Edit) | `format.mjs` | 코드 파일 수정 시 Prettier → ESLint `--fix`, 못 고친 오류는 Claude가 바로 수정 |
| 머지된 브랜치 정리 | PostToolUse (Bash·PowerShell) | `prune-merged-branches.mjs` | `git pull·fetch` 후 원격에서 지워진 로컬 브랜치를 안전 삭제(`-d`)만 |
| 계획 승인 시 이슈 생성 | PostToolUse (ExitPlanMode) | `plan-issue.mjs` | 계획 제목·본문으로 이슈 생성, 담당자 본인, 보드 In progress 칸 (설정법: `issue_적용방법.md`) |
| handoff 문서 관리 | PostToolUse (Write·Edit) | `handoff-check.mjs` | `docs/handoff/*.md`는 최근 날짜 3개만 남기고 나머지는 `archive/`로 이동. 오늘 섹션은 `### 실패한 접근` 필수, 에러 줄은 실제 메시지(백틱)와 `파일:줄` 필수, 어기면 Claude가 바로 수정 |
| 세션 시작 안내 | SessionStart | `session-status.mjs` | 현재 브랜치, 나에게 할당된 이슈, develop보다 뒤처진 커밋 수 표시 |
