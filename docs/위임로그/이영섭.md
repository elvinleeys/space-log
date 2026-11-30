## 2026-11-27

### 구현한 기능
- docs/git.md로 Git 규칙 분리, main 배포·develop 개발 통합 전략 작성 후 GitHub에 develop 브랜치 생성·삭제 방지 보호 적용 (#15)
- .prettierrc.json·prettier-plugin-tailwindcss·eslint.config.mjs 설정, Claude 코드 수정 시 Prettier→ESLint 자동 실행하는 format hook 추가 (#17)
- 세션 시작 시 현재 브랜치·할당 이슈·main 대비 뒤처짐을 알려주는 session-status hook 추가 (#17)
- develop 브랜치 삭제, docs/git.md를 main 단일 브랜치 전략으로 변경 (#17)
- /handoff 인수인계 스킬과 기록 스킬 4개를 한 번에 실행하는 /daily 스킬 추가 (#18)

### 문제와 해결
- prettierrc.json 파일명에 점이 없어 Prettier가 설정을 못 읽음 → .prettierrc.json으로 이름 변경
- tailwindStylesheet 경로의 CSS 파일이 없으면 Prettier 전체가 실패 → apps/web/** overrides에만 경로 지정
- 루트 package.json·.gitignore가 없어 패키지 설치 불가·node_modules 커밋 위험 → package.json(workspaces)·.gitignore 생성
- 기존 prune-merged-branches hook의 빈 catch 블록 ESLint 오류 → 주석 추가로 수정
- 머지 후 자동 삭제 설정 때문에 develop→main 머지 시 develop이 지워질 위험 → develop 삭제 방지 보호 적용 (이후 develop 자체 제거)
- GitHub PR 검색 날짜가 UTC라 한국 시간 새벽 PR이 오늘 목록에서 누락 → 어제부터 검색 후 로컬 날짜로 필터

### /log 위임로그 양식 변경
- 목표: 위임로그를 AI에게 맡긴 지시·검증·직접 수정 중심으로 남기기
- 프롬프트: 위임로그 양식을 목표·프롬프트·결과·검증·수정·배운점으로 설정하게 /log 스킬 수정
- 결과: .claude/skills/log/SKILL.md 양식 6칸으로 변경, /daily 설명 수정 (#20)
- 검증: 이번 /daily 실행으로 새 양식 기록 확인
- 수정: 없음
- 배운점: 기록 양식은 스킬 하나만 바꾸면 /daily까지 따라온다

### 계획 승인 시 이슈 자동 생성 hook
- 목표: plan mode 계획을 승인하면 코드 작성 전에 본인 담당 이슈가 보드 In progress 칸에 생기게 하기
- 프롬프트: plan 확정 후 auto mode로 코드 작성 전 GitHub project In progress에 본인 assignee 이슈를 발행하는 스킬·훅·자동화 방법
- 결과: .claude/hooks/plan-issue.mjs(PostToolUse ExitPlanMode) + settings.json, 비개발자용 issue_적용방법.md (#24)
- 검증: 예시 계획으로 직접 실행해 테스트 이슈 #23 생성·In progress 확인 후 닫음, 이후 실제 승인으로 #42·#44 생성 확인
- 수정: hook 완성 후 쓰기 권한 안내와 적용 방법을 루트 문서에 쉽게 쓰라는 요청 반영
- 배운점: 반드시 일어나야 하는 일은 스킬보다 hook이 확실하다

### 팀원 지정 이슈 발행 /issue 스킬
- 목표: 매핑된 팀원 한 명을 담당자로 이슈를 발행
- 프롬프트: 현재 매핑된 상대 중 한 명을 지정하여 issue를 발행하는 스킬 생성
- 결과: .claude/skills/issue/SKILL.md (문서 약어·git 이름·GitHub 계정 매핑, 칸 미지정 시 Backlog, 발행 전 확인) (#24)
- 검증: 안 함 (담당자에게 알림이 가서 실제 발행은 하지 않음)
- 수정: 없음
- 배운점: git user.name과 GitHub 계정이 다른 팀원이 있어 매핑 표에 계정 칸이 필요하다

### 작업 지침서 검토·보완과 README AI 사용 지도
- 목표: 비개발자도 따라 할 수 있는 작업 순서 문서와 스킬·훅 현황 정리
- 프롬프트: 작업지침서.md 빠진 부분 검토(수정 없이 보고) 후 반영, README에 스킬·훅을 별도 표로 정리
- 결과: 작업지침서.md(처음 준비·매일 순서·/issue·금지 사항), README 스킬 표·훅 표 분리 (#22, #24)
- 검증: 스킬·훅 파일과 설정을 직접 대조
- 수정: 승인 화면 실제 문구는 확인하지 못해 일반 표현으로 둠
- 배운점: 먼저 보고만 받고 반영하면 문서 범위를 사람이 통제하기 쉽다

### PR 머지 시 이슈 Done 자동 이동 확인과 PR 템플릿
- 목표: plan hook이 만든 이슈가 PR 머지 후 Done으로 가는지 확인
- 프롬프트: 수정 없이 보고 → 보완해서 PR 템플릿에 Closes 칸 추가
- 결과: Project 워크플로 Item closed 확인, .github/pull_request_template.md + docs/git.md 이슈 연결 규칙 (#28)
- 검증: 닫은 테스트 이슈 #23이 Done인지 확인, 이후 #45 머지로 #44가 Done 이동 확인
- 수정: gh pr create --body는 템플릿이 적용되지 않아 docs/git.md에도 규칙 추가
- 배운점: Closes #N은 기본 브랜치에 머지될 때만 동작한다

### main·develop·hotfix 브랜치 전략과 GitHub 보호 규칙
- 목표: main은 배포, develop은 개발 통합으로 나누고 두 브랜치가 머지 후 삭제되지 않게 하기
- 프롬프트: 수정 사항 보고 후 응답하면 반영, hotfix 규칙 적용, GitHub 설정 변경 허용, develop→main은 merge commit
- 결과: develop 생성·기본 브랜치 변경, ruleset 2개(삭제·강제 푸시 금지, PR 필수), prune hook에서 main·develop 제외, docs/git.md·CLAUDE.md 등 반영 (#34), 이후 승인 필수 해제 (#37)
- 검증: ruleset 조회, pull 후 로컬 develop·main이 지워지지 않음 확인
- 수정: 설정 명령이 입력 대기로 멈춰 중단 후 재확인, 승인 조건은 사용자 요청으로 0명으로 변경
- 배운점: 기본 브랜치를 develop으로 해야 Closes #N과 브랜치 보호가 함께 맞는다

### 외부 스킬 설치 (find-skills, Supabase)
- 목표: Supabase 로컬 DB로 API를 단계적으로 만드는 데 맞는 스킬 찾기
- 프롬프트: find-skill 설치, supabase cli로 로컬 DB API 작업을 차근차근 질문하며 완성하는 스킬 찾기
- 결과: ~/.claude/skills에 find-skills, supabase, supabase-postgres-best-practices 설치 (저장소 변경 없음)
- 검증: 설치 후 SKILL.md 내용과 실행 파일 유무 직접 확인
- 수정: 없음
- 배운점: 한 번에 다 해 주는 스킬보다 이미 있는 스킬과 조합하는 편이 낫다

### Supabase CLI 버전 고정 설치
- 목표: 팀원 모두 같은 Supabase CLI 버전 사용
- 프롬프트: supabase cli 설치 → 클라우드로 갈 건데 고정 설치가 필요한지 질문 → 고정 설치 후 PR
- 결과: 루트 devDependency supabase 3.4.0 (#41)
- 검증: npx supabase --version 3.4.0
- 수정: 없음
- 배운점: CLI는 클라우드 전환 후에도 migration 반영·타입 생성에 계속 쓰인다

### 기록 생성 API (POST /api/records)
- 목표: UI 확정 전, 로컬 Supabase로 수집 흐름 첫 API 완성
- 프롬프트: 명세에서 가장 먼저 만들 endpoint를 정하고 질문·선택지로 명세를 구체화한 뒤 별도 브랜치에서 구현
- 결과: Next.js 최소 세팅, migration(app_user·record_group·information_record·RLS·가입 트리거·records 버킷), packages/shared 검사·타입, route.ts (#43, 이슈 #42)
- 검증: 테스트 사용자 2명으로 curl 정상·오류·권한 케이스, 실제 업로드, db advisors, Vitest 14개, lint·tsc
- 수정: 질문 11개 답 반영, user 테이블을 app_user로 변경, Prettier가 문서·config까지 포맷한 것을 되돌림
- 배운점: 명세 확인 질문을 코드 전에 몰아서 하면 구현 중 되돌릴 일이 줄어든다

### 기록 1개에 파일 여러 개 + 큰 이미지 줄이기
- 목표: 한 기록에 파일 여러 개, 화면 이름 '제목1, 제목2…', 큰 파일은 줄여서 저장
- 프롬프트: #43의 sub-issue로, 제목이 비면 파일 이름을 따라가고 큰 파일은 줄이는 방법까지 질문으로 하나씩 정해 반영 (PR이 이미 머지된 점 고려)
- 결과: 새 migration record_file, files 배열 API, displayFileName·displayRecordTitle, compressImageIfNeeded (#45, 이슈 #44 → #42 sub-issue)
- 검증: migration up 데이터 보존·db reset, 파일 3개 실제 업로드, 개수·합계 초과·형식 위조·권한·삭제 연쇄 확인, Vitest 32개
- 수정: 빈 제목에 첫 파일 이름을 저장하면 '제목1' 규칙과 충돌해 저장하지 않고 화면에서 보여 주도록 변경, 머지된 migration은 고치지 않고 새로 추가
- 배운점: 이미 머지된 migration은 수정하지 말고 새 migration으로 바꾼다

### 팀 문서 변경 PR 정리
- 목표: 작업 폴더에 있던 문서 변경을 내용 확인 후 PR로 반영
- 프롬프트: 지금까지 변경된 내역 PR / 커밋 / develop으로 PR
- 결과: 챗봇·MCP 검색 제외(#21), 적용방법.md 삭제(#25), AI 정리글 양식·그룹 추천 방식(#33), 기록 삭제 절차·연관 기록(#35)
- 검증: diff로 삭제된 줄 확인
- 수정: #35에서 실수로 지워진 브랜치 전략 결정 줄을 되살림
- 배운점: 남이 만든 변경도 올리기 전에 삭제된 줄을 꼭 본다

## 2026-11-28

### 디자인 싱크 반영: AI 분석하기 버튼·기록 상세·챗봇
- 목표: 디자인팀과 맞춘 'AI 분석하기' 버튼, 기록 상세 AI 분석 영역, 챗봇 분석 요청이 문서에 없어서 문서와 필요한 최소 DB·API를 맞추기
- 프롬프트: 이미지(기록상세_1~4, 챗봇)대로 버튼 클릭 시 분석이 시작되도록 문서 반영 계획 수립, 부족한 정보는 질문·선택지로, 보고 후 응답으로 실행, 브랜치를 옮기고 이미지는 반영 후 삭제해 PR에 올리지 않기
- 결과: screens/07·08 재작성, f02·f03·f04·f07·f09·R4·database.md·glossary·architecture·CLAUDE.md 갱신, migration(analysis_status·analyzed_at·analyzed_context·analysis_moved_at, record_type chat), packages/shared 버튼 판단 함수 (#48, 이슈 #47)
- 검증: db reset으로 migration 3개 적용, db advisors, curl(파일+메모 201·information_content 400·chat 400), Vitest 45개, lint·tsc, 옛 '자동 요약' 문구 검색, PR에 이미지 0개 확인
- 수정: 질문 13개 답 반영, 자동 요약 vs 버튼 검토 보고 후 자동 색인 + 버튼 분석으로 정함, 가공 서버 그룹 추천 위치를 단정하지 않고 확인 필요로 되돌림, 남아 있던 개발 서버 정리
- 배운점: 디자인 이미지는 화면만이 아니라 처리 시점(자동/버튼) 같은 서버 흐름까지 바꾸므로 먼저 흐름 차이를 표로 확인한다

### develop pull·의존성 설치
- 목표: GitHub 변경 내역을 받아오고 데스크톱·worker를 돌릴 수 있게 의존성 설치
- 프롬프트: github 변경내역 pull 받아줘(3회), npm install 해줘, package-lock.json은 되돌려줘, worker requirements 설치해줘
- 결과: develop을 f57d8af → b210dab로 fast-forward, 루트 npm install(51개 추가), apps/worker/.venv 생성 후 requirements.txt 설치
- 검증: git status 확인, worker pytest 58 통과·1 실패(cp949 csv 줄바꿈 추정)·2 건너뜀, tesseract 미설치 확인
- 수정: npm install로 생긴 package-lock.json "peer": true 삭제 16줄을 npm 버전 차이로 보고 되돌림
- 배운점: Windows에서 받은 테스트 샘플 파일은 줄바꿈 변환으로 테스트가 깨질 수 있다

### 시안 v2·화면정의서 기준 문서 정리 + AI 추천·AI 분석 결정 반영
- 목표: 오늘 들어온 시안 v2·화면정의서와 기존 명세의 차이를 찾아, 확정 결정(AI 추천 방식, AI 분석 형식, 버튼 규칙)과 함께 기존 문서에 반영
- 프롬프트: 수집 시 AI 그룹 추천 제외·기본 그룹 미분류·AI 분석은 요약 1줄 + 핵심 3줄·버튼 규칙을 반영해 pull 전 문서와 비교·반영하는 계획 세우기, 이후 "AI 추천은 진행하되 버튼 클릭 시 가공 서버가 파일 내용 + 메모로 기존 그룹 중 추천"으로 정정
- 결과: Explore 에이전트로 차이 목록 작성 → f03·f04·f05·01·05·07·database.md·glossary·decisions·open-questions·CLAUDE.md·worker CLAUDE.md 수정, 화면 명세는 하위 에이전트가 03·04·06·08·09·10·11·README·tasks 정리 (#70, 머지됨)
- 검증: docs 전체에서 `이럴 때 다시 보세요|use_when|핵심 1줄` 검색, git diff 검토
- 수정: 처음 계획한 "AI 추천 제거"를 사용자 정정에 따라 "버튼 → 업로드·가공 후 추천"으로 바꾸고 이름 추천만 제외, 화면정의서 용어를 '한 줄 요약 · 핵심 내용 3개'로 통일
- 배운점: 계획 단계에서 질문으로 범위를 좁혀도 실행 직전 정정이 들어오므로 plan 승인 전에 핵심 결정을 한 번 더 확인한다

### 남은 확인 필요 항목 인터뷰로 결정
- 목표: 문서에 남은 [확인 필요]를 질문·선택지로 채우기
- 프롬프트: /find-skills로 문서 빈틈을 질문으로 채우는 스킬 찾기 → /agent-skills:interview-me "남은 확인 필요 항목 채워줘" → "1번으로 PR #70에 반영해줘"
- 결과: grill-me(mattpocock) 등 스킬 후보 확인, interview-me로 6개 결정(함께 볼 만한 기록, 휴지통 없음, 기간 시작–종료, 챗봇 AI 추천 FAQ, 이메일 + Google 로그인, 그룹 합치기) → decisions·open-questions·02·03·04·06·08·11·f01·f03·f05·R1·화면정의서 반영. #70이 이미 머지되어 후속 PR 생성 (#75)
- 검증: open-questions diff 확인, gh pr view로 #70 머지 상태 확인
- 수정: 로그인은 처음 추측(Google만)이 틀려 이메일 자체 로그인 + Google 연동으로 다시 정리
- 배운점: 반영 전 PR 상태(머지 여부)를 먼저 확인해야 브랜치를 다시 만들지 않는다

### 시안 v3 기준 문서 반영
- 목표: 최신 시안 spacelog-prototype-v3.html·login-v3.html과 다른 문서를 찾아 반영
- 프롬프트: "spacelog-prototype-v3.html이 최신 디자인 버전이니까 이를 분석해서 문서와 다른 부분을 반영 … 계획을 보고해줘"
- 결과: Explore 에이전트가 __bundler 묶음 HTML을 풀어 v2·화면정의서·결정과 비교 → 충돌 8개를 질문으로 결정(AI 추천 기록 상세 이동, 다시 분석 10자, 기간 '전체', 표기 '핵심 1줄 + 요약 3개', 챗봇 새 창·보고서, AI 활용 꺼짐, Google 로그인 계정 연동 줄 숨김, 인증 메일 없음) → 하위 에이전트가 별도 작업 폴더에서 문서 29개 수정, apps/web/CLAUDE.md 낡은 규칙은 직접 수정 (#86)
- 검증: 옛 표현 grep(저장 전·AI 추천' 버튼·한 줄 요약 · 핵심 내용·크게 보기·읽은 기록·연동됨), 07 diff 직접 확인
- 수정: 오늘 앞서 정한 '저장 창 AI 추천'·'한 줄 요약 · 핵심 내용 3개'를 사용자 결정으로 되돌림, design.md는 본문 대신 메모만 추가
- 배운점: 디자인 문서(design.md)의 [v3] 표시가 실제 코드 차이와 달라 시안 HTML을 기준으로 비교해야 한다

### 웹 디자인 토큰과 글꼴
- 목표: design.md 값을 apps/web/src/app/globals.css 공통 토큰으로 넣고, 반응형·모바일(iOS·안드로이드)·배포 시 글꼴 적용 검토
- 프롬프트: "docs/design/design.md를 이용해 global.css에 공통으로 사용될 디자인 토큰을 반영", "반응형 웹을 고려하여 작성된 토큰인지 검토하고, 글꼴의 경우 배포할 시 적용될 것인지 검토해줘", "권장대로 고치고 PR 2개 올려줘"
- 결과: Tailwind v4 @theme 토큰(색·그룹 색 7쌍·글자·모서리·그림자), compact 760·wide 1100 화면 폭 기준, pt-safe·pb-safe·bottom-safe-[n], viewport(viewport-fit=cover·theme-color·color-scheme), min-h-dvh, pretendard 나눠 받기 CSS (#85)
- 검증: npm run build -w apps/web, 빌드 CSS에서 @font-face 92개·meta 태그 확인, Tailwind compile로 클래스 생성 확인, eslint, Vitest 118개 통과. 실제 기기·dev 서버 확인은 안 함
- 수정: 처음 쓴 next/font/local은 2MB 파일을 매 페이지 미리 받고 node_modules 상대 경로가 깨지기 쉬워 나눠 받기 CSS로 교체, package-lock.json의 "peer": true 삭제는 되돌림
- 배운점: 한글 가변 글꼴은 전체 파일이 커서 모바일에서는 글자 범위별 나눠 받기가 낫다

### PR #94와 충돌한 저장 창 AI 추천 문서 정리
- 목표: 시안의 기록 넣기 2단계 추천 흐름과 develop 문서("저장 창에는 AI 추천이 없다")의 충돌을, 열린 PR #94와 충돌하지 않게 정리
- 프롬프트: "#80 issue 관련 PR로 원래 의도와 맞지 않는 문서 작성 … 해당 PR과 충돌하지 않게 이 문서를 수정하고, 불충분한 정보는 질문과 선택지를 통해 결정할 수 있는 계획을 보고"
- 결과: 질문 6개로 결정(2순위, 업로드 후 가공 서버 추천, 데스크톱 포함, 실패 시 분류 안 된 기록, 닫으면 삭제, 최대 5초) → 05·01·f03·R3·decisions(99행 아래)·작업 목록 B5·A12·CLAUDE.md 4개·database·open-questions 수정 (#96)
- 검증: 임시 커밋을 만들어 `git merge-tree`로 #94 브랜치와 시험 병합해 충돌 0, 두 PR 머지 후 decisions.md 두 줄 모두 남고 충돌 표시 없음 확인
- 수정: #94가 바꾸는 파일·줄(design.md, glossary, spec/README, decisions 끝)을 피해서 고침, PR 본문은 큰따옴표 때문에 `--body-file`로 다시 만듦
- 배운점: 열린 PR과 같은 문서를 고칠 때는 merge-tree 시험 병합으로 미리 충돌을 확인할 수 있다

### handoff 문서 관리 hook
- 목표: handoff 문서가 길어져 토큰이 낭비되지 않게 최근 문서만 두고, 실제 에러 메시지·코드 위치와 실패한 접근을 필수로 남기게 하기
- 프롬프트: "handoff md 문서 파일의 길이가 길어질 경우 토큰이 낭비 … 최근 문서 위주로 관리하고, 에러 메시지와 코드 컨텍스트를 명확하게 포함 … 실패한 접근법은 필수로 기재할 수 있는 hook을 생성하는 계획"
- 결과: .claude/hooks/handoff-check.mjs(최근 날짜 3개 유지 + archive 이동, 오늘 섹션 검사, 위반 시 exit 2), 테스트 7개, settings.json 등록, handoff SKILL 양식에 '실패한 접근'·에러 줄 규칙, README hook 표 (#98)
- 검증: `node --test` 7개 통과, 임시 문서로 실행해 archive 이동·14행 위반 안내·CRLF 유지 확인, eslint·Vitest 124개 통과
- 수정: PowerShell 파이프로 hook에 JSON을 넘기면 표준 입력이 비어 Bash로 다시 시험, 테스트는 Vitest 설정을 바꾸지 않고 node --test로 분리
- 배운점: 문서 규칙은 스킬 설명만으로는 지켜지지 않아 hook으로 저장 직후 검사하는 편이 확실하다

## 2026-11-29

### 웹 FSD 구조·규칙과 웹 PRD
- 목표: docs/PRD.md와 시안을 따라 화면을 만들기 전에 웹 구조(FSD)·네이밍·금지 규칙을 코드·문서·린트로 고정하고, 웹 PRD를 정리
- 프롬프트: "NextJS의 App routing을 따르며, FSD 디렉토리 구조를 따르고, 컴포넌트 네이밍 규칙은 PascalCase … `any` 타입 사용 금지, 인라인 스타일 사용 금지 … 제일 처음 진행해야 할 작업은 무엇이며 그에 따른 계획"
- 결과: src/app(라우팅) + src/views(FSD pages층, Next Pages Router와 이름 충돌 회피) 구조, src/lib → src/shared/api 이동, ESLint로 any·style·FSD import 방향 에러, .claude/rules/web-fsd.md, /fsd-slice 스킬, apps/web/PRD.md (#103, 오타 #104)
- 검증: 규칙 위반 임시 파일로 ESLint 에러 6개 확인 후 삭제, 린트·Vitest 124개·웹 빌드 통과
- 수정: FSD 브랜치를 web-prd 브랜치에 merge commit으로 합쳐 PR 하나로 올림, PR 머지 뒤 남은 CLAUDE.md 오타는 별도 PR
- 배운점: Next.js는 src/pages를 Pages Router로 보기 때문에 FSD pages층은 views 같은 다른 이름이 필요하다

### 로그인·회원가입(B2)과 데스크톱 로그인 웹 쪽
- 목표: 시안 spacelog-login.html대로 로그인·회원가입·비밀번호 재설정을 만들고, apps/desktop 코드는 건드리지 않고 데스크톱 로그인 API까지
- 프롬프트: "로그인·회원가입 작업 계획 세워줘", "desktop 경로에 있는 코드만 안 건드리면 상관없으니 원래 계획대로 진행하되 … 디자인 시안대로 간격이나 크기 등 똑같은 형태로 보이도록", "로그인이 잘 이루어졌는지 확인한 뒤 커밋 PR 올려줘"
- 결과: shared/ui 부품, proxy.ts 세션 갱신, 서버 액션(auth-by-email·sign-up·auth-by-google·logout·reset-password), /auth/callback, /reset-password, 데스크톱 /auth/desktop/complete·/api/auth/desktop/token·refresh, migration desktop_login_code, 호스팅 Supabase에 migration 4개 db push (#106)
- 검증: Chrome으로 로컬·호스팅에서 가입·로그인·로그아웃·중복 이메일·next 복귀, 로컬 Mailpit 재설정 링크로 새 비밀번호까지, 가짜 데스크톱 스크립트로 코드·토큰·Bearer 저장 201·갱신, 시안과 계산된 스타일 비교, Vitest 145개
- 수정: 콜백이 localhost로 보내 세션 쿠키가 빠지던 버그, 로그아웃 뒤 만료 안내가 뜨던 버그, Roboto 미적용 버그 수정, 사용자 지적으로 보조 버튼 호버 밑줄 제거와 손가락 커서 추가, 호스팅 시험 계정 삭제
- 배운점: 시안 HTML의 글꼴 이름이 묶음 안 글꼴과 달라 운영체제 글꼴로 보일 수 있어, 시안 비교는 글꼴을 맞춘 뒤 계산된 스타일로 해야 한다

### 데스크톱·웹 로그인 연동 계획과 업로드 완료 API (#111, #118)
- 목표: 가공 서버가 호스팅에서 `permission denied for table information_record`로 멈춘 문제(#111)를 마무리하고, 데스크톱 로그인까지 맡아 Windows·macOS 설치본이 실제 웹으로 로그인·저장하게 함
- 프롬프트: "데스크톱앱의 로그인 연동과 웹 로그인 연동이 가능하게 할 작업 계획을 보고하시오 … windows os와 mac os 2개 모두를 지원하니 … 반영하시오", "mac os는 코드 수정이 필요할 때만 고려하고 test에는 적용하지 않는다 … 임시 아이디를 생성하여 확인한다"
- 결과: 권한 migration이 호스팅에 미적용인 것을 찾음(사용자가 db push), POST /api/records/{id}/uploaded + 오류 코드 RECORD_NOT_FOUND·UPLOAD_INCOMPLETE (#119), 데스크톱 웹 주소를 빌드 때 넣는 MAIN_VITE_WEB_URL (#120)
- 검증: 라우트 테스트 4개 포함 Vitest 164개·린트·데스크톱 typecheck·build, 빌드 결과물에 주소가 들어가는지 확인
- 수정: 운영 DB db push는 자동 권한 검사가 막아 사용자가 직접 실행, macOS 확인 항목은 사용자 지시로 문서 안내로만 바꿈
- 배운점: migration이 머지돼도 호스팅 DB에는 따로 push해야 적용되니, `supabase migration list --remote`로 먼저 확인한다

### Vercel 웹 빌드 실패 수정 (#123)
- 목표: main을 Vercel에 배포할 때 `next build`가 exit 1로 실패하는 원인을 찾고 고침
- 프롬프트: "build시 발생되는데 … 무슨 문제인지 분석하고 어떻게 해결할지 계획을 세워줘", 추가 로그 "16 packages are looking for funding … 이 또한 반영해서 검토해주시오"
- 결과: Vercel이 apps/web에서만 npm install을 해서 루트 devDependency(typescript·vitest)가 빠지고, 웹 테스트 파일 타입 검사에서 `Cannot find module 'vitest'`로 실패하는 것을 재현. apps/web devDependencies에 두 패키지 추가 (#123)
- 검증: 임시 폴더에서 apps/web만 `npm ci` → `npm run build`로 수정 전 실패·수정 후 성공 확인, 배포 성공
- 수정: npm install이 섞은 package-lock.json의 peer 줄 변경을 빼고 apps/web 두 줄만 직접 넣음
- 배운점: npm workspaces에서 워크스페이스 폴더 안의 npm install은 그 워크스페이스 의존성만 설치한다

### 배포 웹으로 데스크톱 로그인·저장 실제 확인 (#125)
- 목표: 배포 웹(https://web-ten-delta-98.vercel.app)과 데스크톱 개발 실행으로 시험 계정 로그인·PDF 저장까지 확인
- 프롬프트: "web.ts에 직접 두지 않고, .env 설정으로 value값을 적용할 수 있게 .env.example에 어떻게 작성할지 명시해줘", "내가 직접 확인할 수 있도록 진행방법과 임시 id 비밀번호를 알려줘"
- 결과: apps/desktop/.env.example(MAIN_VITE_WEB_URL, 값은 사용자가 비움) (#125), 호스팅에 임시 시험 계정 생성, Vercel에 SUPABASE_SECRET_KEY가 빠진 것을 찾아 해결, PDF 기록 queued까지 확인 후 기록 삭제
- 검증: 배포 API에 가짜 코드를 보내 500(키 없음)인 것 확인, 사용자가 데스크톱 로그인 성공 확인, 호스팅 DB·Storage에서 PDF 크기 257,635바이트 일치·queued 확인
- 수정: .env.production 커밋을 block-env hook이 막아 web.ts 상수로 바꿨다가, 사용자 요청으로 .env.example 방식으로 되돌림. Electron 실행 파일이 없어 `node node_modules/electron/install.js`로 내려받음
- 배운점: 공개키만 쓰는 화면이 동작해도 비밀키 환경변수 누락은 드러나지 않으니, 비밀키를 쓰는 API를 따로 찔러 확인한다

### 웹 홈 List와 공통 틀 (B16, #132)
- 목표: 웹 PRD 기준 다음 작업으로, 저장한 기록을 볼 홈 List(목록 창·검색·기간 바·기록 표)를 시안대로 만든다
- 프롬프트: "web의 PRD를 참고해서 다음 작업에 대한 계획을 보고해줘", "옆에 그룹창을 닫았을 때 … home 버튼으로 변경 … 직접 지정 버튼 클릭시 … 그 아래쪽에 기간지정이 나타난다"
- 결과: entities(record·group), features(search-records·select-period·switch-view), widgets(list-panel·record-list), views/home/api 조회, 기간 계산(shared/lib/period.ts, 한국 시간), 달력 팝업, 빈 상태 안내
- 검증: Vitest(기간·검색 조건 이스케이프·제목 표기), 시안 HTML 묶음을 풀어 Playwright로 계산된 스타일을 뽑아 비교, 시험 계정으로 1440·900·390·320px 스크린샷
- 수정: 조회 함수를 entities index에 두면 클라이언트로 server-only가 딸려 와 views/home/api로 옮김, 직접 지정 바를 툴바보다 위 z-순서로, 날짜 칸을 시안 달력으로 교체, 빈 상태 문구를 표와 버튼 사이 정중앙에 맞춤(사용자 지적)
- 배운점: 묶음(bundler) 시안은 리소스를 풀어 컴포넌트 원본을 읽고, 렌더된 화면에서 계산된 스타일을 뽑는 게 가장 정확하다

### 체크·삭제·그룹 이동과 모바일 형식 (B17·B19, #132)
- 목표: 목록 체크박스, 두 번 눌러 지우기, 그룹 이동(새 그룹으로)과 1100px 미만 모바일 화면을 스크린샷대로 만든다
- 프롬프트: "각 리스트에는 … 체크박스가 존재해서 … 한 번 더 '1개 지우기' 클릭", "모바일 웹 화면은 준비가 안된 것 같은데 … 참고해서 수정", "기록 리스트를 이루는 박스 내에 스크롤", "새 그룹은 '새 그룹1', '새 그룹2' 이런식으로"
- 결과: features/delete-records(삭제 절차 deleting → Storage → DB), features/move-records('새 그룹 N'·기존 그룹, 완료 토스트), SelectBox·TipBubble·흰 토스트, 모바일 상단바·사이드바·그룹별 스위치·카드 안 스크롤, 기간 메뉴 text-fluid(시안과 다르게 가로 스크롤 없음)
- 검증: 삭제·이동 서버 액션 테스트(순서, Storage 실패 시 DB 보존, 남의 그룹 거절), 시험 계정으로 실제 삭제·이동, 모바일 페이지 scrollHeight=화면 높이와 카드 내부 스크롤 측정, 빈 상태 중심 좌표 일치(591=591, 549=549)
- 수정: 머리줄 체크 아이콘이 회색 글자색을 물려받아 흰색 고정, 모바일 제목 줄이 눌려 카드와 겹쳐 flex-none, Qdrant 단계는 색인이 빈 구현이라 주석만 남김
- 배운점: flex 세로 배치에서 min-h-0으로 안쪽 스크롤을 만들면, 줄어들면 안 되는 줄(min-h 지정)도 같이 눌리니 flex-none을 붙인다

### Qdrant 벡터 색인 연결 (#137, 이슈 #136)
- 목표: 가공 서버의 빈 벡터 저장(NullIndex)을 Qdrant로 바꿔 문서 수집 준비를 하고, 웹 삭제·그룹 이동 때 Qdrant도 맞춘다
- 프롬프트: "vector db가 필요한 곳에 연결해서 문서 수집할 준비 … qdrant vector db로 연결할 예정이고 그에 따른 계획을 세워줘", "api key만 넣으면 바로 사용할 수 있게 .env.example에 어떻게 넣을지도 수정해줘", "key 발급은 끝났고 모든 것을 넣었는데 테스트해줘"
- 결과: 사용자 결정(OpenAI text-embedding-3-small, 컬렉션 records 하나, Qdrant Cloud)대로 apps/worker ai/embed.py·index/qdrant.py(자동 컬렉션 생성, uuid5 점 id, payload에 글 없음), embedding_model 기록, apps/web shared/api/qdrant.ts로 삭제·이동 동기화, .env.example·database.md·decisions.md
- 검증: pytest(QdrantClient(":memory:")와 가짜 임베딩), Vitest(Qdrant 실패 시 동작), 실제 Qdrant Cloud + 호스팅 Supabase로 메모 2개 queued → done·점 1·2개·group_id 갱신·삭제 0개·404 확인 후 시험 기록 삭제
- 수정: lockfile peer 줄 변경을 빼고 새 항목만 반영, 포맷 hook이 let을 const로 바꾼 테스트 변수 복구, 사용자 .env는 고치지 않고 임시 환경변수(WORKER_SECRET)로 시험
- 배운점: 사용자가 넣은 .env를 확인할 때는 값 대신 이름과 비었는지만 출력해 키가 기록에 남지 않게 한다

### /prompt 기록에서 비밀값이 든 prompt 빼기 (#141, 이슈 #140)
- 목표: 채팅에 붙인 보고에 WORKER_SECRET 원문이 들어 있어, /prompt·/daily가 그 prompt를 docs/prompts에 기록해 GitHub에 올라가지 않게 한다
- 프롬프트: "이전에 보낸 prompt 내역 삭제해줘" (선택: 문서 기록에서 빼기 + 비밀값 교체)
- 결과: .claude/skills/prompt/secrets.mjs(비밀 환경변수 값·긴 16진수·sk- 키·JWT 판별), record.mjs가 해당 prompt를 통째로 빼고 개수만 출력, SKILL.md 제외 목록 추가
- 검증: node --test 자체 검사(걸러낼 5가지·남길 6가지), 오늘 실제 세션을 문서 임시 복사본에 돌려 '비밀값이 있어 1개 건너뜀'과 복사본에 값 없음 확인
- 수정: 세션 파일은 사용자 결정대로 고치지 않음, 노출된 WORKER_SECRET은 사용자가 Render·Vercel에서 교체
- 배운점: 기록 자동화(prompt 원문 수집)는 비밀값 유출 통로가 될 수 있어 저장 전에 거르는 장치가 필요하다

### 배포본에서 기록이 queued에 멈추는 문제 (#143, 이슈 #142)
- 목표: Vercel 환경변수가 맞는데도 Render에 POST /process가 오지 않아 기록이 queued에 멈추는 원인을 찾고 고친다
- 프롬프트: "왜 이런 문제가 발생했는지 검토하고 수정계획 세워줘 … 이밖에도 문제가 있는지 검토", 재처리 범위 선택: "가공 서버가 깨어날 때 다시 처리"
- 결과: 웹 worker.ts를 after()로 감싸 응답 뒤에도 요청을 끝까지 기다림, timeout 5초 → 60초, 거절 상태 코드 로그, 두 라우트 maxDuration 90, 가공 서버 시작 시 2분 넘게 멈춘 기록 20개까지 다시 처리(lifespan → reprocess_stale, list_stale)
- 검증: Vitest worker.test.ts(after 안에서 기다림·헤더·401 로그), pytest(멈춘 기록 찾기·다시 처리), 호스팅 DB에서 list_stale 읽기 전용 실행으로 멈춘 기록 6개 확인
- 수정: 받은 분석(after) 외에 Render 잠 깨는 시간(30초~1분)보다 짧은 5초 timeout과 없는 재처리 장치를 추가로 찾음, sed로 넣은 maxDuration이 주석 줄에 붙어 Edit로 바로잡음
- 배운점: 서버리스에서는 응답 뒤 기다리지 않는 fetch가 끊기니, 응답 뒤 작업은 after(waitUntil)로 감싸야 한다

## 2026-11-30

### 홈 빈 상태 정리와 웹 기록 넣기 창 (B8·B16, #154, 이슈 #147)
- 목표: 새 빈 상태 규칙(N1·N3·N5·N7)을 List에 반영하고, 휴대폰에서도 저장할 수 있는 웹 기록 넣기 창을 만든다
- 프롬프트: "기록 list에 대해 [N1~N8 빈 상태 최종 정리] … 기록 넣기는 image (4).png … 이를 반영해서 다시 계획 세워줘", "모달 창의 크기나 background의 불투명도 … 로딩 화면 … spacelog-prototype.html에 있는 디자인 시안을 따라서 구성해줘"
- 결과: hasAnyRecord로 N1·N3/N5 판정, '분류 안 된 기록' 숨김, N7 토스트(FallbackNotice), 물어보기 말풍선, features/add-record(1단계 [파일 올리기]/[메모 쓰기], 준비 화면, 2단계 폼, 끌어다 놓기·붙여넣기, buildRequest + Vitest)
- 검증: Vitest, 시험 계정으로 메모·파일·유튜브 링크 실제 저장, 1440·390 스크린샷, 시안 묶음을 풀어 W01 템플릿 값과 대조
- 수정: 시안 크기(440×560, 덮개 40%+흐림 4px)로 다시 맞춤, 로딩 화면은 추천이 없어 '파일을 준비하고 있어요'로 문구 조정(사용자 결정), 옛 개발 서버가 3000번을 잡고 있어 저장 500이 나 새로 띄움
- 배운점: 오래 켜 둔 개발 서버는 환경이 어긋날 수 있어, 이상한 500이 나면 먼저 포트를 잡은 프로세스를 확인한다

### 웹을 새 디자인 기준에 맞추기 (#159, 이슈 #157)
- 목표: 바뀐 시안·tokens.md·화면정의서와 다른 웹 화면·globals.css·명세를 한 번에 맞춘다
- 프롬프트: "현재까지 완료된 web의 페이지와 globals.css, 그리고 문서에서 반영이 되지 않은 항목들을 전체적으로 수정하는 계획을 보고한다", 이어서 토스트 위치·그룹 선택 시 보기 전환 숨김 지적
- 결과: 그룹 색 sky·gray·red(shared GROUP_COLORS, migration 20261130100000 색 제한·기존 cyan→sky), 토스트(흰 알약, 하단 76px, 말풍선 있으면 위로, body 포털), N7 토스트 크기, 검색 0개 한 줄, 기록 넣기 F-17 ④(링크·글 항목, 섞이면 막기, 휴대폰 뒤로 가기로 닫기)
- 검증: Vitest·lint·build, 조사 에이전트 3개로 시안·토큰·화면정의서 차이 수집, 시험 계정 스크린샷, migration 적용 뒤 cyan 그룹 저장 거부(400) 확인
- 수정: tokens.md보다 시안 실제 값(검색창 0.24 등)을 따름, 토스트를 기간 바 아래로 옮겼다가 사용자 지적으로 하단으로 되돌림, 뒤로 가기는 Next가 popstate 중 리렌더해 리스너가 빠지던 문제를 ref로 해결
- 배운점: 디자인 문서 표와 시안 코드가 다르면 시안 코드(실제 렌더 값)가 기준이고, 문서 차이는 PR에 질문으로 남긴다

### 홈 Space 보기 (B6, #164, 이슈 #162)
- 목표: 시안의 3D 우주(행성·우주인)를 웹 Space 보기로 옮긴다
- 프롬프트: "space 모드를 진행할 예정인데 … assets … spacelog-prototype.html … 실제 web에 적용하기 위한 계획을 세워 보고해줘" (결정: three.js 직접, shape 칸 추가, 보기용 그룹 창, [확인 필요]는 시안대로)
- 결과: widgets/space-view(engine.ts = 시안 spacelog-3d.js 이식, layout.ts 위치·크기·깊이, SpaceView 준비 중·N2/N4/N6·검색 결과), public/space 행성·우주인 webp, migration 20261130120000 group_shape, 보기 기억 쿠키, 목록 창 Space 형식
- 검증: Vitest(layout·planetImage·parseView), Playwright + 소프트웨어 WebGL로 착륙·E·드래그·검색·N6·1280px 접힘·모바일 스크린샷, migration 적용 확인
- 수정: 행성 색은 Safari가 canvas filter를 못 써 미리 칠한 파일로, 우주인 셰이더 보정은 최신 three와 맞지 않아 뺌, 이름표 transform이 Tailwind translate와 겹쳐 style로만 숨김, 확대 버튼은 시안에 없어 사용자 지적으로 제거
- 배운점: 시안 묶음(html)은 manifest의 gzip+base64를 풀면 엔진 원본 JS를 그대로 읽을 수 있다

### Space 그룹 창·새 그룹 만들기·비행 안내 (B7, #164)
- 목표: 시안 W02 그룹 창(이름·기간 칩·체크·그룹 편집)과 '+ 새 그룹', '처음이라면 이렇게 날아요'를 시안대로 만든다
- 프롬프트: "기록 리스트 창인데 … 이미지로 현재 구현된 웹 화면과 다르고 … 그룹 수정이나 다른 그룹과 합치기 등 메뉴", "새 그룹 만들기 버튼 동작을 만들어 보자", "고리가 다른 행성에 닿는데 … 탐사선은 원 내부에 … 그룹 분류를 덮고 있는 것 같아"
- 결과: GroupPanel(이름 바꾸기, 기간 칩 개수, 체크 이동·삭제, 수정·합치기·삭제 시트, 행성 미리 보기), features/manage-group(createGroup·updateGroup·removeGroup + Vitest), shared/api/removeRecords, NewGroupForm, PlanetThumb panel/swatch 비율, 비행 안내 키 칸
- 검증: 시험 그룹으로 이름 바꾸기·수정·이동·합치기·함께 삭제 실제 실행 스크린샷, 테스트 229개, 시험 데이터 정리
- 수정: 마지막 그룹 규칙은 사용자 결정(사용자 그룹은 모두 삭제 가능), '>'는 B10으로 미룸, 색상 칸을 그룹 창 머리 값이 아닌 시안 npLooks 값으로 고침, 목록 칸이 -mb-4로 넘쳐 안내를 덮던 것 수정
- 배운점: 같은 썸네일이라도 시안은 쓰는 자리(머리·색상 칸)마다 다른 비율을 쓰니 자리별 값을 확인한다

### 이미지 용량과 Cloudinary 검토 (코드 변경 없음)
- 목표: Space·새 그룹에 쓰는 이미지가 배포 때 부하가 될지, Cloudinary로 옮길지 검토한다
- 프롬프트: "이미지 용량이 커서 부하가 클 것 같은데 cloudinary에 올리는 방법은 어떤지 검토만 해줘"
- 결과: 문제는 저장 위치보다 표시 크기에 비해 큰 원본(32px 칸에 1672px 그림)이라 판단, 쓰는 크기로 미리 줄인 파일 + /space 장기 캐시를 권장, Cloudinary는 사용자 업로드 썸네일(B9·B10) 때 검토
- 검증: public/space 파일 크기·해상도 측정(행성 2.6MB, 우주인 1.1MB)
- 수정: 없음
- 배운점: 이미지 부하는 CDN보다 먼저 '보이는 크기에 맞는 파일인지'를 본다

### 그룹 QA 반영 (#180)
- 목표: '분류 안 된 기록' 편집 잠금, 목록 창 그룹 메뉴, Space 썸네일 등 QA 지적을 고친다
- 프롬프트: "일단 기록 리스트 페이지에서는 그룹 수정이 일어나는데, 왼쪽 메뉴에서는 ... hover 상태일 때 ... 메뉴가 보여야", "그룹 수정 메뉴를 들어갔다 나오면 기록 개수가 아닌 ...만 나타나는 현상 ... 부작용을 수정"
- 결과: 목록 창 그룹 행 … 메뉴(수정·합치기·삭제), '분류 안 된 기록'·전체 보기 메뉴 숨김, 행성 썸네일, 숫자 자리 정렬
- 검증: 시험 계정 브라우저 확인과 스크린샷(확인 후 삭제)
- 수정: 메뉴를 나온 뒤 숫자 대신 …만 남던 부작용을 고침 (세부 원인은 확인 안 됨)
- 배운점: hover로 바꾸는 자리는 포커스가 남아 있을 때도 원래 내용이 돌아오는지 본다

### 기록 상세 1단계 (B10, #186)
- 목표: 시안 W-03 기록 상세를 List·Space에 `?record=`로 연다
- 프롬프트: "현재 기록 상세 보기 스타일이 디자인 시안과 매우 다르니까 ... 동일한 스타일로", "썸네일 이미지가 존재하지 않고 날짜도 {월}월 {일}일에 넣음 ... 행성 색깔로 굵은 글씨"
- 결과: widgets/record-detail(메모 자동 저장 PATCH, 링크, 그룹 옮기기, 삭제, ‹ n / n ›), 넣은 날 그룹 색 굵은 글씨 + n일 전
- 검증: 시안 W-03 템플릿을 풀어 값 대조, 시험 계정 캡처 비교
- 수정: 오래된 PATCH가 새 메모를 덮던 경쟁을 저장 줄 세우기(promise 큐)로 고침, 기록·그룹 조인에 외래 키 이름을 붙여 두 FK 모호 오류 해결
- 배운점: UI는 시안 묶음을 풀어 실제 마크업 값을 그대로 옮겨야 한다 (메모리 저장)

### 기록 상세 AI 분석 (#192)
- 목표: 'AI 분석하기'·다시 분석·메모에 옮기기·지우기를 만든다
- 프롬프트: "apps/web/PRD.md 문서에 따라 다음 작업 계획을 보고해줘" → "진행해줘"
- 결과: POST·DELETE /api/records/{id}/analysis, 분석 중 3초 조회, AI 활용 꺼짐 403, AnalysisArea
- 검증: Vitest, 로컬 가공 서버로 실제 분석 실행
- 수정: Next 개발 서버가 "Jest worker encountered child process exceptions"로 500을 내 다시 띄움, 가공 서버가 .env를 읽지 않아 환경변수를 넣어 실행
- 배운점: 가공 서버를 띄울 때는 .env를 먼저 환경에 올린다

### 함께 볼 만한 기록과 돌아가기 띠, 가공 서버 분석 재시도 (#196)
- 목표: 연관 기록 3개와 돌아가기 띠를 만들고 분석 ReadError에 대비한다
- 프롬프트: "함께 볼만한 기록이 나오는지 돌아가기 띠가 있는지 직접 확인하기 위해서 더미 데이터를 넣어줘", "위 가공서버 지적도 수정해줘"
- 결과: findRelatedRecords(유사도 0.8 이상 3개), 주소 from 돌아가기 띠, 가공 서버 httpx.TransportError 2회 시도·실패 위치 로그·analyzing 멈춤 수정
- 검증: 더미 데이터로 브라우저 확인, pytest
- 수정: ReadError는 재현하지 못해(동시 640회 등 모두 정상) 일시적 끊김으로 보고 재시도만 넣음
- 배운점: 재현 안 되는 오류는 대응과 함께 다음에 원인을 찾을 로그를 남긴다

### 기록 상세 AI 추천 (#199)
- 목표: '분류 안 된 기록'에서 기록 상세 'AI 추천'으로 그룹을 추천받는다
- 프롬프트: "A 부터 진행해줘"
- 결과: POST /api/records/{id}/recommendation → 가공 서버 /recommend, 남은 추천 재사용, 가공 전·꺼진 그룹 비활성
- 검증: Vitest, 브라우저 확인
- 수정: 확인 안 됨
- 배운점: 이미 남긴 추천이 있으면 AI를 다시 부르지 않아 빠르고 싸다

### 빠른 분류 카드와 빈 목록 머리줄 (B9, #207)
- 목표: 화면정의서 F-08 빠른 분류 카드를 만든다
- 프롬프트: "...무슨 기능인지 설명하고 어떻게 구현할 것인지 계획세워서 보고해줘", "리스트 형태에서 기록이 아무것도 없을 때 ... 표시 줄이 비활성화 상태로 존재 ... 수정해줘", "모바일 시안 이미지와 같이 일단 차이도 메꿔줘"
- 결과: UnsortedCards(최근 3개, 그룹 버튼·새 그룹), 빈 목록 머리줄, 모바일 구분선
- 검증: 시험 계정 브라우저 확인
- 수정: 빈 목록에서 비활성 머리줄이 남던 것과 모바일 차이를 사용자 지적으로 고침
- 배운점: 빈 상태에서도 머리줄·구분선 같은 틀이 시안과 같은지 본다

### 물어보기 챗봇 1단계 (B11·B18, #215, 이슈 #208)
- 목표: 시안대로 챗봇 창과 스트리밍 답을 만든다
- 프롬프트: "이제 apps/web/PRD.md에 명시된 챗봇을 진행해야 할텐데, 디자인은 docs/design/spacelog-prototype.html을 따라 ... 스트리밍 형태로 ... 불충분한 정보는 문답을 통해 결정"
- 결과: POST /api/chat(NDJSON meta·delta·done), AI 회사별 스트리밍 fetch(shared/api/ai/stream.ts), chat_conversation·chat_message, widgets/chat-panel(대화·FAQ·목록·설정), 챗봇 설정 서버 액션
- 검증: Vitest, 시험 계정으로 실제 AI 스트리밍·출처·FAQ·꺼진 그룹·대화 이어보기 확인, 시안 캡처 비교
- 수정: 시안과 다른 머리(뒤로 버튼·점)·닫기 크기·입력 테두리·'기록 넣기' 숨김을 캡처 비교로 맞춤, 챗봇 기본 모델을 gpt-6.2-sol로(사용자 결정), 다른 담당의 자막 migration과 버전 20261130140000이 겹쳐 내 것을 150000으로 바꾸고 호스팅 기록을 고친 뒤 적용
- 배운점: migration은 머지 전 버전이 겹치는지 develop과 꼭 비교한다

### 물어보기 챗봇 2단계와 이어 묻기 (#224, 이슈 #217)
- 목표: 기록으로 저장·바로가기·길잡이·버튼 끌기를 만들고, 같은 대화 이어 묻기를 보완한다
- 프롬프트: "챗봇 2단계 진행 계획 세워줘 ... 쉽게 설명해줘", "'이전 대화 내용 중 이것을 분석해줘' 라는 질문에는 답변이 가능할까?" → "이번 PR에 이어 묻기 보완도 함께 넣어줘"
- 결과: POST·DELETE /api/chat/messages/{id}/record, chat_message.saved_record_id, FAQ act 바로가기, GuideOrb, 물어보기 버튼 끌기(위치 기억), 이어 묻기(직전 질문 + 앞 답 출처)
- 검증: Vitest, 브라우저 26개 항목, 실제 AI로 이어 묻기 답 확인
- 수정: 길잡이가 그려지기 전에 위치를 잡아 날지 않던 것을 useLayoutEffect로, '기록 넣기' 위 자리가 챗봇 창에 덮여 아래·왼쪽 순으로 자리 찾기, chat 기록이 상세에서 아무것도 안 보이던 것 수정
- 배운점: 시안 규칙을 옮길 때 우리 화면 배치에서 그 규칙이 그대로 통하는지 캡처로 확인한다

### 물어보기 챗봇 3단계 (#238, 이슈 #227)
- 목표: 묶음 분석 보고서·긴 답 새 창·기록 하나 분석·'분류 안 된 기록 정리해줘'를 만든다
- 프롬프트: "챗봇 3단계 c:\teamp-project_2\apps\web\PRD.md 문서에 따라 진행해줘" (결정: 계산+AI 한 번, 낱말은 규칙, 60초 기다림, 최근 10개)
- 결과: entities/chat/lib/report.ts(서버 계산), chat_message.report, ReportWindow(요약 ↔ 전체 보고서), shared/api/startAnalysis.ts(기록 상세와 공용), _lib/reportPlan·analyzePlan·recommendPlan
- 검증: Vitest 332개, 실제 AI·가공 서버로 브라우저 25개 항목, 시안 캡처 비교
- 수정: 보고서 답의 출처 카드를 시안처럼 뺌, 요약 지시를 '‘기록 제목’ — 한 줄'로 다듬음, 조사 '은/을' 어색함 수정, 7만 자 페이지 분석은 60초를 넘어 시간 안내 답으로 끝남
- 배운점: 숫자는 서버가 세고 AI는 문장만 쓰게 하면 보고서가 틀리지 않는다

### AI 연결(MCP) (#251, 이슈 #248)
- 목표: 이미지 시안대로 연결 키와 MCP 서버를 만들어 Claude가 기록을 찾기·저장·수정·삭제하게 한다
- 프롬프트: "MCP 연동이나 html 시안에는 존재하지 않고 이미지 파일로써 전달받았다 ... 이미지와 같이 동작하도록 구현하는 계획을 보고", "파란색 점선 표시는 표시를 위함이니 다른 디자인 토큰과 차이를 두지는마", "복사하지 않고 '다음' 버튼 클릭시에는 안 뜨는데 이것 보완해줘"
- 결과: ai_connect_key·trashed_at RLS(migration 20261130180000), features/connect-ai 서버 액션, app/api/mcp(공식 SDK, x-api-key, 도구 6개), 가공 서버 30일 정리, 'AI로 저장' 표시, 챗봇 설정 '분류 안 된 기록' 잠금
- 검증: Vitest 346개·pytest, MCP SDK 클라이언트로 실제 연결 13개 항목, 브라우저 25개 항목·이미지 비교
- 수정: 키 창 위치를 이미지처럼 챗봇 자리·모바일 전체 화면으로, 복사 안 하고 [다음]도 창 안에서 묻기(사용자 지적), 포트 3000을 잡은 기존 개발 서버를 허락받고 끔
- 배운점: Claude 웹 커스텀 커넥터의 요청 헤더는 베타라, 헤더 방식 인증은 Claude Code 기준으로 먼저 확인한다
