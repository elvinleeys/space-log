# 역할
Next.js 웹. 수집 + 찾기 + 관리를 맡는다.
- 화면: 로그인, 메인 우주, 행성 상세 패널, 기록 넣기, 기록 목록, 기록 상세, 물어보기, 설정 (P1: 연결, 블랙홀)
- 서버 API: 기록 생성, 업로드 권한 발급, 가공 요청 전달, 조회·검색, 챗봇, 데스크톱 로그인 지원

# 디자인 시스템
스타일링 작업 시 반드시 아래 파일들을 참조할 것:
- 디자인 가이드: `docs/design/design.md`, 토큰 값: `docs/design/tokens.md` (둘이 다르면 시안과 같은 쪽을 따른다)
- CSS 변수: `apps/web/src/app/globals.css`

새 컴포넌트 생성 시 design.md와 globals.css의 규칙을 따르며 globals.css의 변수를 함께 업데이트한다.


# 명세
- 웹 PRD: apps/web/PRD.md (목표·범위·원칙 요약. 세부 동작은 아래 명세가 기준)
- 화면: docs/spec/screens/ (02~11)
- 기능: docs/spec/features/ (f01~f12)
- 작업 목록: docs/tasks/dev-b-web.md

# 구조 (FSD)
- Next.js App Router + FSD. 층: app(라우팅·전역 스타일) → views(화면, FSD의 pages층) → widgets → features → entities → shared. 아래 층은 위 층을 import하지 않는다
- 라우트 파일(`src/app/**/page.tsx`)은 views를 불러 렌더만 한다. 서버 전용 연결(Supabase·worker)은 `src/shared/api`
- 슬라이스는 kebab-case 폴더 + `ui/`·`model/`·`api/`·`lib/` 세그먼트, 밖으로는 `index.ts`로만 내보낸다
- 컴포넌트는 PascalCase이고 파일명도 컴포넌트명과 같다 (`EmailLoginForm.tsx`). 훅은 `useXxx.ts`, 그 밖은 camelCase
- 금지: `any`, 인라인 `style` (ESLint 에러). 새 슬라이스는 `/fsd-slice` 스킬로 만든다. 상세: `.claude/rules/web-fsd.md`

# 화면 규칙
- 웹 UI 기준은 시안(docs/design/spacelog-prototype.html)과 docs/design/design.md·tokens.md. 배치·동작은 docs/spec/screens와 화면정의서, 색·글자·모서리 등 값은 apps/web/src/app/globals.css의 디자인 토큰을 쓴다
- 화면 글자는 '기록'·'그룹'을 쓰고 '별'·'행성'이라고 쓰지 않는다. Space에서 그룹은 행성 모양, '분류 안 된 기록'은 성운 모양
- 기간 필터(전체·오늘·이번 주·이번 달·직접 지정)의 기준은 기록의 만든 시각(넣은 날)
- 처리 중(uploading, queued, processing)인 기록도 화면에 보여 준다
- 휴대폰 웹에서도 열람과 저장이 되어야 한다 (반응형)

# API 규칙
- 사용자 확인은 Supabase 인증 세션 기준. 다른 사용자의 기록·그룹에 접근하지 못하게 할 것
- 기록 생성 시 status uploading, 업로드 완료 알림 시 queued로 바꾼 뒤 worker에 가공 요청. 파일 없는 기록(memo·highlight·url·video)은 생성할 때 바로 queued로 만들고 가공 요청
- 파일 기록은 파일(1~10개, 합계 50MB)마다 record_file 행과 서명 업로드 주소(createSignedUploadUrl)를 발급. 경로는 `user_id/record_id/file_id.확장자`, 비밀키 클라이언트는 이때만 쓴다. 발급이 하나라도 실패하면 기록을 지워 되돌린다
- 업로드 완료 알림은 모든 파일이 Storage에 있을 때만 queued로 바꾼다
- 요청 검사·응답 형식은 packages/shared의 validateCreateRecordRequest와 타입을 따른다. 오류 응답: `{ error: { code, message } }` (INVALID_INPUT 400, TOO_MANY_FILES 400, UNAUTHORIZED 401, GROUP_NOT_FOUND 404, RECORD_NOT_FOUND 404, UPLOAD_INCOMPLETE 409(업로드 완료 알림 때 Storage에 없는 파일이 있음), FILE_TOO_LARGE 413, RECORD_TOO_LARGE 413, UNSUPPORTED_FILE_TYPE 415)
- 화면의 기록 제목·파일 이름은 packages/shared의 displayRecordTitle·displayFileName으로 만든다 (DB에 저장하지 않음)
- 로그인 확인: 데스크톱은 `Authorization: Bearer 토큰`, 웹은 쿠키 세션 (getAuthedClient)
- 저장 때 worker에 보내는 요청은 자동 가공(글자 추출 + 원문 조각 벡터)만. AI 분석은 보내지 않는다
- information_content는 memo·highlight 본문 전용. 다른 형식의 메모는 original_context (기록 상세의 '메모')
- AI 분석 API: `POST /api/records/{id}/analysis`(분석·다시 분석·다시 시도. analysis_status를 analyzing으로 바꾸고 worker `/analyze` 요청, 202. 대상이 아닌 형식 400 ANALYSIS_NOT_SUPPORTED, 'AI 활용 꺼짐' 그룹 403 AI_DISABLED_GROUP, 분석 중 409 ANALYSIS_IN_PROGRESS, 메모에 새로 쓴 글자 10자 미만 409 ANALYSIS_UNCHANGED), `DELETE /api/records/{id}/analysis`(지우기: AI 정리글 비우고 analysis_status none, 요약본 벡터만 삭제). '메모에 옮기기'는 `PATCH /api/records/{id} { move_analysis: true }`(이미 옮겼으면 409 ANALYSIS_ALREADY_MOVED). 화면은 분석 중일 때 3초마다 다시 읽는다
- 기록과 그룹을 함께 읽을 때는 외래 키 이름을 붙인다: `record_group!information_record_group_id_owner_id_fkey(...)` (추천 그룹 suggested_group_id 연결이 있어 이름 없이는 조회가 실패한다)
- 메모 자동 저장 `PATCH /api/records/{id}` (original_context·source_url, 검사는 packages/shared validateUpdateRecordRequest. '메모에 옮기기' 시 analysis_moved_at은 AI 분석 단계에서). 버튼 판단은 packages/shared canStartAnalysis·canReanalyze·canMoveAnalysisToMemo
- Storage 파일을 화면에 보여 줄 때는 비공개 버킷 그대로 두고, 서버가 본인 기록임을 확인한 뒤 1시간짜리 서명 주소(createSignedUrls)를 만든다. 기록 상세는 시안대로 썸네일이 없어 지금은 쓰지 않는다
- 챗봇 '기록으로 저장'은 chat 기록(analysis_status done, 답변은 summary·summary_detail, 근거 기록은 summary_detail.sources). POST /api/records로는 chat을 만들 수 없다
- worker 요청에는 X-Worker-Secret 헤더를 붙이고, 응답을 기다리지 않고 바로 클라이언트에 응답
- worker 전달이 실패해도 queued로 남겨 두면 worker의 재처리가 처리한다

# 데스크톱 로그인 지원
- 데스크톱은 '/login?port=&challenge=&state='로 연다. 로그인 화면은 next를 '/auth/desktop/complete?…'로 바꿔, 로그인 성공 뒤 일회용 코드를 발급하고 http://127.0.0.1:포트/callback?code=&state= 로 보낸다 (127.0.0.1만)
- 코드 교환 'POST /api/auth/desktop/token { code, verifier }' → { accessToken, refreshToken, expiresAt }, 갱신 'POST /api/auth/desktop/refresh { refreshToken }'. 코드는 해시만 저장(desktop_login_code, 60초, 한 번 쓰면 삭제), 세션은 웹과 별개로 새로 발급
- 화면 세션: proxy.ts가 매 요청 Supabase 쿠키를 갱신하고 로그인 안 된 화면 요청을 '/login?next='로 보낸다. 로그인·가입·로그아웃은 서버 액션(features/auth-by-email·sign-up·auth-by-google·logout·reset-password)

# 챗봇 (Next.js 서버에서 처리)
- API: `POST /api/chat { question(1~400자), conversation_id? }` → 줄마다 JSON(NDJSON) `meta{conversation_id, sources}` → `delta{text}` 여러 번 → `done{message_id, action}` (또는 `error`). 형식은 packages/shared ChatStreamEvent·splitNdjson. 대화 `GET /api/chat/conversations`, `GET·DELETE /api/chat/conversations/{id}`
- 질문 갈래(entities/chat detectIntent): FAQ와 맞는 사용법 질문 → FAQ 답 그대로(AI 없음), 기간 정리('이번 주 기록 정리해줘') → 그 기간 기록으로 AI 답, 나머지 → 질문 벡터로 Qdrant 검색 → DB 재확인(status done, 꺼진 그룹 제외) → AI 답. 출처 최대 3개
- 답 AI: `AI_PROVIDER`·`AI_API_KEY`·`CHAT_MODEL`(비우면 openai는 gpt-6.2-sol, 나머지는 가공 서버 기본값), SDK 없이 회사별 스트리밍 API를 fetch (shared/api/ai/stream.ts). 질문 임베딩 shared/api/ai/embed.ts
- 대화는 chat_conversation·chat_message에 질문·답마다 저장. '챗봇이 읽지 않을 그룹'은 features/chat-settings 서버 액션
- '기록으로 저장': `POST /api/chat/messages/{id}/record` → chat 기록(분류 안 된 기록, status·analysis_status done, 가공 서버를 부르지 않음, Qdrant에 넣지 않음) + chat_message.saved_record_id. 취소 `DELETE` 같은 주소는 removeRecords(기록 삭제 절차). 양식 변환·제목은 packages/shared chatAnswerToSummary·chatRecordTitle
- 이어 묻기: 같은 대화의 최근 메시지 6개(HISTORY_TURNS)를 프롬프트에 넣고, 검색 글은 직전 질문 + 이번 질문, 앞 답의 출처(chat_message.sources)를 재료에 더한다 (app/api/chat/_lib/followUp.ts). 출처도 loadRecords로 다시 확인해 지운 기록·꺼진 그룹은 빠진다
- 3단계 갈래(entities/chat detectIntent 순서): '분류 안 된 기록 정리해줘' → app/api/chat/_lib/recommendPlan.ts(최근 10개, 남은 추천 또는 worker recommendGroup) / 기간·그룹 정리 → reportPlan.ts(서버 계산 entities/chat/lib/report.ts + AI 요약, done 사건과 chat_message.report에 보고서) / '‘제목’·이 기록 분석해줘' → analyzePlan.ts(shared/api/startAnalysis.ts로 시작, 2초마다 최대 60초 기다림). 기록 상세 분석 API도 같은 startAnalysis를 쓴다
- 바로가기는 FAQ 항목의 act(entities/chat/model/faq.ts)가 done 사건 action으로 간다. 길잡이 대상 버튼은 `data-guide="add|search|period|space"` 속성으로 찾는다 (widgets/chat-panel/lib/guide.ts)
- 질문 벡터는 worker와 같은 임베딩 모델로 만든다. 모델 이름은 한 곳의 설정값을 같이 쓸 것
- Qdrant 연결 코드는 서버 코드에만 두고, packages/shared/src/vector의 인터페이스를 구현한다
- Qdrant 검색에는 user_id 필터를 반드시 건다
- status가 deleting인 기록은 화면, 챗봇, MCP 찾기, 연관 기록 어디에도 보여 주지 않는다
- 웹 챗봇과 MCP 찾기 결과에서 ai_search_excluded가 참인 그룹의 기록을 반드시 뺀다 (기록 목록·우주 화면은 그대로 보여 줌). 검색할 때 제외 그룹 id 목록을 Qdrant 조건으로 넘겨 group_id로 거른다
- 같은 그룹(화면: AI 활용 꺼짐)의 기록은 AI 분석('AI 분석하기'·다시 분석·챗봇 기록 하나 분석)과 기록 상세 'AI 추천'도 거절한다. 2순위 저장 창 추천은 이 그룹을 추천 결과로 고르지 않는다. 자동 가공과 가공 후 그룹 추천은 그대로
- 기록의 그룹을 바꾸거나 그룹 삭제 시 기록을 옮기면, 그 record_id의 Qdrant 벡터 group_id도 같은 요청 안에서 갱신한다
- 답변 재료는 요약본, 하이라이트 문장, 메모 글. URL·영상 링크의 원문 글은 저장하지 않으므로 쓰지 않는다
- 내 기록에 없으면 찾지 못했다고 답하고 외부 지식으로 답하지 않는다. 근거 기록(그룹, 제목)을 함께 돌려준다

# AI 연결 (MCP)
- 서버 `app/api/mcp/route.ts`(공식 MCP SDK, 상태 없는 Streamable HTTP). 인증은 OAuth: Supabase Auth OAuth 2.1 서버가 토큰을 발급하고, 요청마다 `Authorization: Bearer` 토큰의 사용자를 확인해(`_lib/auth.ts` ownerOfToken) 그 사용자의 도구를 새로 만든다(`_lib/server.ts`). 토큰이 없거나 틀리면 401 + WWW-Authenticate(보호 자원 정보 `app/.well-known/oauth-protected-resource`, proxy 제외 경로)
- 도구 데이터는 `_lib/store.ts` 한 곳: 비밀키로 동작하므로 모든 조회에 owner_id를 건다. 'AI 활용 꺼짐' 그룹·trashed_at·deleting 규칙도 여기서만
- 동의 화면 `/oauth/consent`(views/oauth-consent, features/connect-ai api/consent.ts의 getAuthorizationDetails·approve·deny). 연결된 앱 목록·끊기는 api/apps.ts(listGrants·revokeGrant). 모두 세션 클라이언트. Supabase 대시보드 Authentication → OAuth Server를 켜고 Authorization Path `/oauth/consent`, 동적 클라이언트 등록을 켜야 동작한다
- AI가 지운 기록은 trashed_at만 남긴다. 사용자 조회는 RLS가 숨기고, 그룹 삭제 때는 보관 기록을 '분류 안 된 기록'으로 옮긴 뒤 지운다 (features/manage-group removeGroup)
- AI로 저장한 기록(collected_from mcp)은 목록·Space 그룹 창·상세 종류 줄 끝에 '· AI로 저장' (entities/record AI_SAVED_LABEL)

# 기록 삭제 · 휴지통 (docs/spec/screens/13-trash.md)
- [삭제](List·상세·그룹 창, 그룹 '기록까지 모두 삭제')는 휴지통으로 보낸다: trashed_at·trashed_by('user'), Qdrant·Storage는 그대로 (features/delete-records deleteRecords). 30일 뒤 가공 서버가 지운다
- 휴지통 기록은 select RLS로 숨겨져 있어 조회·되살리기·완전 삭제는 shared/api/trash.ts 한 곳에서 비밀키 + owner_id로만 한다 (세션으로 사용자를 먼저 확인). 화면은 `?bin=1` (List widgets/trash-list, Space space-view TrashPanel, 상세 RecordDetail trash 모드)
- 완전 삭제(휴지통)는 db.md '기록 삭제 절차': status deleting → Qdrant 벡터 → Storage 파일 → DB (shared/api/removeRecords). 챗봇 '저장 취소'는 휴지통 없이 이 절차로 바로 지운다
- 그룹을 지우면 그 그룹의 휴지통 기록은 '분류 안 된 기록'으로 옮기고 trash_group_lost(화면 '없어진 그룹'), 합치기면 합칠 그룹으로

# 연관 기록 (기록 상세)
- 이 기록의 요약본 벡터로 Qdrant를 검색해 유사도 0.8 이상 중 상위 3개를 링크로 보여 준다. 자기 자신 제외, user_id 필터
- 결과는 DB에서 다시 확인해 없거나 deleting인 기록을 뺀다
- 연결하기·삭제 버튼 없이 보기 전용. 연결(모아보기·별자리)과 별개
- AI 분석이 없어 요약본 벡터가 없는 기록은 연관 기록(화면: 함께 볼 만한 기록)을 보여 주지 않는다

# 그룹 삭제
- 빈 그룹은 같은 자리에서 '삭제'를 한 번 더 눌러 지운다
- 기록이 있으면 '기록을 다른 그룹으로 옮기고 삭제'와 '기록까지 모두 삭제' 중 하나를 묻고 진행. 기록까지 삭제하면 기록마다 기록 삭제 절차를 따른다

# 미정 — 구현 전에 사용자에게 선택지를 주고 물어볼 것
- 검색 결과 표시 위치, 검색 범위, 의미 검색 사용 여부
- AI 그룹 추천: 1순위 기록 상세 'AI 추천'은 구현됨(`POST /api/records/{id}/recommendation` → 가공 서버 `/recommend`, '분류 안 된 기록'이 아니면 409 NOT_IN_DEFAULT_GROUP, AI 활용 꺼짐 403 AI_DISABLED_GROUP, 가공 전 409 RECORD_NOT_READY, 남은 suggested_group_id가 있으면 AI를 부르지 않음). 남은 것: 2순위 저장 창(웹 기록 넣기, 데스크톱) 추천 흐름은 파일을 넣는 즉시 기록을 만들고 가공 서버가 추천, '넣기' 전 기록은 목록·검색·챗봇에서 숨기고 닫으면 삭제 (데스크톱에서도 부를 수 있는 API, docs/spec/screens/05-add-record.md)
- 그룹 삭제 시 옮길 그룹 고르는 방식, '분류 안 된 기록' 보호
- 실패한 기록 삭제를 다시 시도하는 주체 (가공 서버의 주기 작업, 웹 서버)
- 그 밖은 docs/open-questions.md
