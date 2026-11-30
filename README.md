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

## 실행 방법

### 준비

| 도구 | 버전 |
| --- | --- |
| Node.js | 22 이상 (npm workspaces) |
| Python | 3.11 (가공 서버) |
| Supabase 프로젝트, Qdrant, OpenAI 키 | 각 서비스에서 발급 |

### 1. 설치

```bash
git clone https://github.com/elvinleeys/space-log.git
cd space-log
npm install                      # 맨 위에서 한 번만
cd apps/worker && python3.11 -m venv .venv && .venv/bin/pip install -r requirements.txt && cd ../..
```

### 2. 환경변수

각 폴더의 `.env.example`을 복사해 값을 채웁니다. 값은 저장소에 올리지 않습니다 (`.env` 커밋은 훅이 막습니다).

| 파일 | 들어가는 것 |
| --- | --- |
| `apps/web/.env` | Supabase 주소·키, 가공 서버 주소·비밀값, Qdrant, 임베딩·AI 키 |
| `apps/worker/.env` | 가공 서버 비밀값(웹과 같게), Supabase 비밀키, Qdrant, 임베딩·AI 키 |
| `apps/desktop/.env.production` | 수집앱이 붙을 웹 주소 (설치 파일 만들 때만) |

DB 테이블은 `supabase/migrations/`를 순서대로 적용합니다 (`npx supabase db push`). 구조는 [db.md](db.md)에 있습니다.

### 3. 실행

```bash
npm run dev -w apps/web                                              # 웹 http://localhost:3000
cd apps/worker && .venv/bin/uvicorn main:app --port 8000 --env-file .env   # 가공 서버
SPACELOG_WEB_URL=http://localhost:3000 npm run dev -w apps/desktop  # 수집앱 (로컬 웹에 연결)
```

### 4. 확인

```bash
npm run lint
npm run test                          # 웹·수집앱·공용 (Vitest)
cd apps/worker && .venv/bin/pytest    # 가공 서버
```

수집앱 설치 파일은 `npm run dist -w apps/desktop`으로 만듭니다 (`apps/desktop/CLAUDE.md` '빌드').

## 팀과 역할

팀 TWUO · 4명

| 이름 | 직군 | 맡은 부분 |
| --- | --- | --- |
| 한가영 | 개발 | 수집앱(데스크톱), 가공 서버(글자 추출·색인·자막), 설문 웹, 웹 계정·Google 연동·랜딩 |
| 이영섭 | 개발 | 웹(화면·API·챗봇), AI 연결(MCP 서버), Git 규칙·훅·스킬, 배포 |
| 신선이 | 디자인 | 시안 v1·v3, 화면정의서 취합, 디자인 문서·에셋, 랜딩 시안, 시연 영상 |
| 전현우 | 디자인 | 시안 v2, 화면정의서 v1·v2, 로고 G1, AI 연결 화면 시안, 랜딩 표지, 발표 장표 |

## 고른 메뉴

| 메뉴 | 어디에 썼나 | 맡은 사람 |
| --- | --- | --- |
| Supabase DB | 기록·그룹·파일 저장, RLS, migration, AI 연결 로그인(OAuth 2.1 서버), [db.md](db.md) | 이영섭, 한가영 |
| Next.js | 웹 화면·서버 API·서버 액션, Vercel 배포 | 이영섭, 한가영 |
| RAG 챗봇 | 물어보기: 질문을 벡터로 바꿔 Qdrant에서 내 기록을 찾고, 그 안에서만 답하며 출처를 보여 줌 | 이영섭 (색인을 만드는 가공 서버: 한가영) |
| MCP | MCP 서버 직접 만들기: Claude·Claude Code에서 내 기록 찾기·저장 (`apps/web/src/app/api/mcp`). 개발 중 Chrome DevTools·Supabase MCP 활용 | 이영섭 (서버), 한가영 (활용) |
| 서브에이전트 · 훅 · 스킬 | 훅 6개, 스킬 7개 (아래 AI 사용 지도) | 이영섭 |
| Claude Design | 시안·디자인 시스템·화면정의서 캡처 | 신선이, 전현우 |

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
- 지운 기록은 휴지통에 30일 동안 남아, 되살리거나 완전 삭제할 수 있습니다 (Space에서는 휴지통 창)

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

### 6. AI 연결 (평소 쓰는 AI에서 찾기·저장)

- Claude(웹·데스크톱)나 Claude Code에 Spacelog 서버 주소를 넣고 Spacelog에 로그인·동의하면(OAuth), 그 AI 안에서 내 기록을 찾고 저장·수정·삭제할 수 있습니다 (MCP 서버)
- 연결된 앱은 설정에서 보고 끊을 수 있습니다
- AI가 넣은 기록은 'AI로 저장'으로 표시되고, AI가 지운 기록도 휴지통에 30일 동안 남습니다
- '챗봇이 읽지 않을 그룹'은 연결한 AI도 읽거나 저장하지 못합니다

## 시스템 아키텍처

데이터는 세 곳에 나뉘어 있습니다. 원본 파일은 Supabase Storage, 기록·그룹 같은 일반 데이터는 Supabase DB, 검색용 벡터는 Qdrant입니다. Supabase DB가 기준 데이터이고, Qdrant는 DB와 Storage로 다시 만들 수 있는 색인입니다.

```mermaid
flowchart LR
  subgraph clients[수집하는 앱]
    desktop[수집앱<br/>Electron · 저장만]
    web[웹 화면<br/>Next.js · 저장·찾기·AI]
  end
  api[웹 서버 API<br/>Next.js · Vercel]
  storage[(Supabase Storage<br/>원본 파일)]
  worker[가공 서버<br/>FastAPI · Render]
  db[(Supabase DB<br/>기준 데이터)]
  qdrant[(Qdrant<br/>벡터 색인)]
  ai[AI<br/>임베딩 · 요약 · 추천 · 챗봇]
  clients -- 1 기록 생성 --> api
  clients -- 2 파일 업로드 --> storage
  api -- 3 가공 요청 --> worker
  storage -- 4 파일 읽기 --> worker
  worker -- 5 상태·분석 저장 --> db
  worker -- 6 벡터 저장 --> qdrant
  worker -. 임베딩·분석 .-> ai
  api -- 7 조회·저장 --> db
  api -- 8 챗봇 검색 --> qdrant
  api -. 챗봇 답 .-> ai
```

**저장 흐름**

1. 수집앱과 웹이 웹 서버 API에 기록을 만들고 업로드 권한을 받습니다
2. 파일은 Storage에 직접 올립니다. 메모·하이라이트·링크·영상 링크는 이 단계가 없습니다
3. 웹 서버 API가 가공 서버에 가공을 요청하고 바로 응답합니다
4. 가공 서버가 형식별로 글자를 뽑습니다 (PDF·HTML·텍스트는 글자 추출, 이미지는 OCR, 링크는 원문, 영상은 자막)
5. 뽑은 글을 문장 경계에서 조각내 벡터로 만들어 Qdrant에 넣고, 처리 상태를 DB에 저장합니다

**찾기와 AI**

- 챗봇: 웹 서버 API가 질문을 벡터로 바꿔 Qdrant에서 찾고, DB에서 기록을 다시 확인한 뒤 답합니다. 찾을 때는 항상 사용자 식별값으로 걸러 내 기록만 봅니다
- AI 분석과 그룹 추천: 사용자가 누를 때만 가공 서버가 글을 다시 읽어 만듭니다. 저장할 때 자동으로 요약하지 않습니다

**지키는 원칙**

- 링크와 영상은 주소만 저장하고 원문 글은 저장하지 않습니다. 예외로, 수집앱이 넘긴 유튜브 자막은 AI 분석용으로 60,000자까지 남깁니다 (배포 서버가 유튜브에서 다시 받지 못하기 때문입니다)
- 출처 링크가 있는 파일은 가공이 끝나면 Storage 원본을 지우고 출처 링크로 봅니다. 내 컴퓨터에서 올린 파일과 화면 캡처는 원본을 유지합니다
- API 키와 비밀값은 서버(웹 서버, 가공 서버)의 환경변수에만 둡니다. 수집앱과 브라우저 코드에는 넣지 않습니다
- 수집앱 로그인은 브라우저의 웹 로그인으로 넘긴 뒤 로컬 주소로 돌려받습니다 (loopback + PKCE). 토큰은 OS 암호화 저장소에 둡니다

자세한 내용은 [docs/architecture.md](docs/architecture.md), 데이터 구조는 [db.md](db.md), 결정과 이유는 [docs/decisions.md](docs/decisions.md)에 있습니다.

**폴더 구성** (npm workspaces 모노레포)

| 폴더 | 내용 |
| --- | --- |
| `apps/desktop` | 수집앱 (Electron: main / preload / renderer) |
| `apps/web` | 웹 화면과 서버 API (Next.js, FSD 구조) |
| `apps/worker` | 가공 서버 (FastAPI, Python) |
| `packages/shared` | 공통 타입과 수집 함수 (기록 생성 → 업로드 → 완료 알림) |
| `packages/ui` | 두 앱이 함께 쓰는 컴포넌트 (로고) |
| `supabase/migrations` | DB 테이블 변경 기록 |
| `docs` | 명세, 데이터 구조, 결정 기록, 작업 목록 |

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| 웹 | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, three.js (Space 보기) |
| 수집앱 | Electron 45, electron-vite, React 19, Tailwind CSS 4, electron-builder (설치 파일) |
| 가공 서버 | Python, FastAPI, Uvicorn, pypdf · BeautifulSoup (글자 추출), Tesseract (OCR), youtube-transcript-api |
| 데이터 | Supabase (Postgres, Auth, Storage), Qdrant (벡터 검색) |
| AI | OpenAI 임베딩 `text-embedding-3-small` (1536차원). 요약·추천·이미지 설명·챗봇은 환경변수로 고르는 AI (OpenAI, Claude, Gemini 중) |
| 인증 | Supabase Auth (이메일, Google), 수집앱은 loopback + PKCE |
| 배포 | 웹 Vercel, 가공 서버 Render (Docker), 수집앱 GitHub Releases |
| 테스트·품질 | Vitest, pytest, ESLint, Prettier |

## AI 사용 지도

### 기능별

| 부분 | 만든 도구 | 쓴 프롬프트 · 스킬 | 사람이 결정한 것 |
| --- | --- | --- | --- |
| 수집앱 (데스크톱) | Claude Code | [prompts/한가영.md](prompts/한가영.md), `/readme` · `/log` | 끌어다 놓기·저장 창 흐름, 우주인 캐릭터 동작, 로그아웃되면 로그인 창, 설치 파일 배포 방식 |
| 가공 서버 | Claude Code | [prompts/한가영.md](prompts/한가영.md) | 원문은 저장하지 않음, 영상 자막만 6만 자까지 남김, 문장 경계로 조각 나누기 |
| AI 분석 (핵심 1줄 + 요약 3개) | 서버 AI (`ANALYSIS_MODEL`) | [prompts/서비스-프롬프트.md](prompts/서비스-프롬프트.md) 2장 v3 | 직군별 양식 대신 화면에 보이는 것만, 메모와 함께 검토, 지어내지 않기 |
| 그룹 추천 | 서버 AI (`RECOMMEND_MODEL`) | [prompts/서비스-프롬프트.md](prompts/서비스-프롬프트.md) 3장 v3 | 기존 그룹 번호로만 답하기, 추천은 기록 상세 한 곳, 자동으로 옮기지 않음 |
| 웹 화면·API | Claude Code | [prompts/이영섭.md](prompts/이영섭.md), `/fsd-slice` | FSD 폴더 구조, 시안 기준 화면, 서버 API 응답 형식 |
| 물어보기 챗봇 | OpenAI 임베딩 + 서버 AI | [prompts/서비스-프롬프트.md](prompts/서비스-프롬프트.md) 1장 v3 | 내 기록 안에서만 답, 숫자는 서버가 세고 AI는 문장만, 이어 묻기는 같은 대화 안에서만 |
| AI 연결 (MCP 서버) | Claude Code | [prompts/이영섭.md](prompts/이영섭.md) | 도구 6개, 처음 연결 키 방식에서 OAuth로 바꿈, AI가 지운 기록은 휴지통에 30일 보관 |
| 시안·화면정의서·로고 | Claude Design | [prompts/신선이.md](prompts/신선이.md), [prompts/전현우.md](prompts/전현우.md) | 화면 구조와 문구, 우주 콘셉트, 로고 G1, 랜딩 표지 |
| 랜딩·설치 버튼 | Claude Code | [prompts/한가영.md](prompts/한가영.md) | 표지 3초 뒤 랜딩으로 전환, 카드 차례로 돌리기, 설정에도 설치 버튼 |
| 화면 확인·DB 조회 | Chrome DevTools MCP, Supabase MCP | — | 배포 주소에서 직접 써 보고 확인할 항목 |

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
