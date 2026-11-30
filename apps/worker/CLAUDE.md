# 역할
FastAPI 가공 서버. 업로드된 기록에서 글자를 뽑아 요약하고 임베딩해 저장한다.
담당: 개발자 A·B 함께 (docs/tasks/README.md, 작업 목록은 docs/tasks/dev-b-web.md B4)

# 명세
- docs/spec/features/f04-process-index.md
- 데이터 구조: db.md

# 명령어
- python -m venv .venv 후 가상환경 활성화
- pip install -r requirements.txt (fastapi, uvicorn 포함)
- uvicorn main:app --reload: 개발 서버 (앱 파일은 main.py, 앱 객체 이름은 app)
- 개발 서버 실행 중 /docs 에서 요청·응답 형식 확인
- pytest: 테스트
- 새 패키지는 requirements.txt에 버전과 함께 추가

# 배포
- Render의 Web Service(Docker, Free)에 올린다. 이미지는 `Dockerfile`로 만든다 (Tesseract 한국어·영어, cairo 포함)
- Render 설정: 저장소 https://github.com/elvinleeys/space-log (공개 주소로 연결, 자동 배포 없음 → 'Manual Deploy'), 브랜치 main, Root Directory `apps/worker`, Health Check Path `/health`
- Render 환경변수: `WORKER_SECRET`(운영용 값, 로컬과 다르게), `SUPABASE_URL`, `SUPABASE_SECRET_KEY`. AI를 쓰게 되면 `AI_PROVIDER`·`AI_API_KEY`. 벡터 색인은 `QDRANT_URL`·`QDRANT_API_KEY`·`EMBEDDING_API_KEY` (`EMBEDDING_MODEL`은 기본값, 웹과 같게). 값은 Render 화면에만 넣는다
- 웹(Vercel)에는 `WORKER_URL`(Render 주소)과 같은 `WORKER_SECRET`을 넣는다 (웹 담당)
- 내 컴퓨터에서 이미지 확인: `docker build -t spacelog-worker apps/worker` → `docker run -e WORKER_STORE=memory -e WORKER_SECRET=test -p 8000:8000 spacelog-worker` → http://localhost:8000/health
- 시스템 프로그램이 필요한 패키지를 더하면 `Dockerfile`의 apt 목록도 함께 고친다
- 무료 플랜 한계: 15분 요청이 없으면 잠들고 깨어나는 데 30초~1분 걸린다. 웹은 응답을 돌려준 뒤(after) 최대 60초까지 기다린다(apps/web/src/shared/api/worker.ts). 그래도 놓친 기록은 아래 '재처리'로 다음에 켜질 때 처리된다. 메모리 512MB

# 처리 흐름
1. apps/web에서 가공 요청 수신. X-Worker-Secret 헤더가 다르면 거부
2. 즉시 응답하고 백그라운드에서 처리
3. Supabase에서 기록 조회, status를 processing으로 변경
4. 형식별 글자 추출
   - PDF, HTML, txt, md, csv: 글자 추출
   - jpeg, jpg, png, svg: OCR
   - URL: 원문을 가져와 글자 추출 (원문 글은 저장하지 않음)
   - 영상 링크(유튜브 등): 자막 또는 음성을 글로 변환. 수집앱이 자막을 받아 가공 요청에 실어 보내면(`transcript`) 유튜브에 가지 않고 그 글을 쓴다 (배포 서버는 유튜브가 막는다). 이렇게 받은 자막만 가공이 끝난 뒤 record_source_text에 남긴다: 분석이 읽는 길이(config.ANALYSIS_MAX_CHARS)까지, 실패해도 기록은 done
   - 원문을 못 가져온 링크·영상(인스타그램, 유료 기사, 자막 없음, 유튜브의 서버 차단)과 원문이 50자 미만인 URL은 실패로 두지 않고 링크만 저장한다: 제목·주소·메모로 벡터를 만들어 done (config.MIN_PAGE_TEXT)
   - 하이라이트: 요약하지 않고 선택 문장 그대로
5. 원문 조각 벡터 여러 개를 만들어 Qdrant에 저장 (AI 정리글은 만들지 않음)
6. '분류 안 된 기록'이면 뽑은 글자·파일 이름·메모로 기존 그룹 중 하나를 추천해 suggested_group_id에 저장 (그룹은 옮기지 않음). 기록 상세 'AI 추천' 버튼은 `POST /recommend`(동기 응답 `{ group_id }`)로 받아, 글자를 원본·출처에서 다시 읽고(analysis.read_sources) 같은 방식(뽑은 글자 + 메모 + 기존 그룹)으로 추천해 바로 돌려준다 (suggested_group_id에도 남김, 실패하면 group_id null). 2순위로 저장 창(웹 기록 넣기·데스크톱)에서 미리 올린 '넣기' 전 기록도 같은 방식으로 추천한다 (docs/spec/features/f03-group-recommend.md)
7. Supabase에 embedding_model 저장
8. status를 done으로. 실패 시 failed + error_message 저장
9. done이고 source_url이 있는 파일 기록이면 Storage 원본 삭제

# AI 분석 흐름 ('AI 분석하기'·다시 분석·챗봇 요청 때만)
1. apps/web에서 분석 요청 수신 (X-Worker-Secret). analysis_status는 웹 서버가 analyzing으로 바꿔 둔다
2. 글자를 다시 읽는다: Storage 원본, 원본이 지워진 출처 링크 파일·URL·영상은 원문을 다시 가져옴 (원문 글은 저장하지 않음). 영상은 남겨 둔 자막(record_source_text)이 있으면 그것을 먼저 쓴다
3. 파일 여러 개 + 메모(original_context, 있으면)를 함께 검토해 AI 정리글 1개 생성: 핵심 1줄(one_line) + 요약 3개(key_points) (양식: db.md). 직군별 관점 없이 일반적인 관점으로 쓴다
4. 요약본 벡터 1개(one_line + key_points)를 기존 요약본 벡터를 지운 뒤 Qdrant에 저장
5. summary·summary_detail·analyzed_at, analyzed_context(분석 때 메모) 저장, analysis_moved_at 비움, analysis_status done. 실패 시 failed
- 일시적 네트워크 오류(httpx.TransportError: 응답을 읽다 끊김·연결 실패)면 2초 쉬고 한 번만 다시 한다 (config.ANALYSIS_ATTEMPTS·ANALYSIS_RETRY_SECONDS). AI 답 형식 오류처럼 다시 해도 안 되는 오류는 바로 failed. 로그에는 기록 내용 없이 오류 종류와 난 자리(파일:함수)만 남긴다 (2026-11-30 결정)
- 저장 직전 status가 deleting이거나 기록이 없으면 멈춘다
- 'AI 활용 꺼짐'(ai_search_excluded) 그룹의 기록은 분석하지 않는다 (웹 서버가 먼저 거절)

# FastAPI 규칙
- 요청·응답 형식은 Pydantic 모델로 선언한다. 웹 서버와의 약속이므로 바꾸면 apps/web의 호출 코드도 같은 PR에서 수정
- OCR, PDF 추출처럼 CPU를 오래 쓰는 작업을 async def 안에서 직접 실행하지 말 것 (그동안 서버 전체가 멈춤). 가공 함수는 일반 def로 두고 백그라운드에서 실행
- [확인 필요: 백그라운드 실행 방식과 동시 처리 개수. BackgroundTasks, 프로세스 풀, DB의 queued 상태를 대기열로 쓰는 방식 중 선택]

# Qdrant 규칙
- 구현: index/qdrant.py, 임베딩은 ai/embed.py. `QDRANT_URL`이 있으면 main.get_index가 Qdrant를 고르고, 없으면 저장하지 않는 index/null.py (컬렉션·차원·payload 색인은 db.md Qdrant)
- 기록 1개에서 벡터가 여러 개 나온다. 벡터 식별값을 기록 식별값과 같게 쓰지 말 것
- payload 필수: user_id, record_id, group_id, vector_kind(summary 또는 chunk). chunk는 chunk_index도 저장
- group_id는 Qdrant에 저장하기 직전에 DB에서 현재 값을 다시 읽어 넣는다 (가공 중 그룹이 바뀌어도 옛 값이 들어가지 않게)
- 같은 시점에 status도 다시 확인한다. deleting이거나 기록이 없으면 Qdrant에 저장하지 않고 가공을 멈춘다 (가공 중 삭제 대비)
- 같은 기록을 다시 처리하면 그 record_id의 기존 벡터를 지운 뒤 새로 저장 (조각 수가 바뀔 수 있음)
- 원문 조각 글은 payload에 넣지 않는다 (URL 원문 미저장 결정)
- Supabase 저장이 먼저, Qdrant 저장은 그 다음. Qdrant에만 있는 데이터를 만들지 말 것

# 재처리
- 지금: 가공 서버가 켜질 때(잠에서 깰 때 포함) 2분 넘게 queued·processing인 기록을 오래된 것부터 20개까지 다시 처리한다 (main.py lifespan → pipeline.reprocess_stale, config.STALE_MINUTES·STALE_LIMIT). 시작과 /health를 막지 않게 따로 돌린다. deleting인 기록은 대상이 아니다
- 끊긴 AI 분석: 분석은 이 서버 안에서만 도므로, 켜질 때 analysis_status가 analyzing인 기록은 모두 failed로 바꾼다(요청을 받기 전에, main.py _fail_interrupted_analyses → store.fail_analyzing). 분석하지 않는 형식이 /analyze로 오면 그 기록도 failed로 바꾼다. 화면이 '분석 중'에 멈추지 않고 '다시 시도'가 나오게
- 같은 때 휴지통에 넣은 지(사용자·AI 모두) 30일이 지난 기록(trashed_at)을 기록 삭제 절차(deleting → Qdrant → Storage → DB)로 지운다 (pipeline.purge_trashed, config.TRASH_DAYS·TRASH_LIMIT). 하나가 실패해도 다음은 계속하고, 실패한 기록은 다음에 다시
- 주기적 재처리(켜져 있는 동안 몇 분마다)는 아직 없다 [확인 필요: 백그라운드 실행 방식]
- 같은 기록을 여러 번 처리해도 결과가 같아야 한다 (멱등성)

# 파일 규칙
- 원본 파일: 출처 링크(source_url)가 있는 파일은 가공 성공(done) 후 Storage 원본을 지우고 출처 링크로 본다. 출처 링크가 없는 파일(내 컴퓨터에서 올린 파일, 화면 캡처)은 원본을 유지한다. 가공에 실패한 파일은 지우지 않는다
- 원본 삭제는 Supabase에 done을 저장한 뒤 마지막 단계에서 한다 [확인 필요: 삭제 후 file_path를 비울지, 삭제 시각을 따로 남길지]
- 타입별 추출 로직은 processors/ 폴더에 함수로 분리. FastAPI 경로 함수에 직접 작성 금지
- OpenAI·Supabase·Qdrant 키와 X-Worker-Secret은 환경변수로만 읽기

# 테스트
- processors/ 함수는 pytest로 테스트 (샘플 파일은 tests/fixtures/)
- API는 FastAPI의 TestClient로 테스트 (X-Worker-Secret 거부 확인 포함)

# 미정 — 구현 전에 사용자에게 선택지를 주고 물어볼 것
- 재시도 방식 (AI 분석은 정함: 위 'AI 분석 흐름'. 자동 가공의 재시도는 미정)
- 자막이 없는 영상의 음성 변환 방법, 영상 길이 제한
- 요약본이 없는 하이라이트·메모의 벡터 재료
- 메모도 요약할지
