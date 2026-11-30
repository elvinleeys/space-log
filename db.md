# 데이터 구성

예시값은 화면 확인용으로 지어낸 값이다. 모든 테이블에는 만든 시각(created_at)이 들어가며 표에서는 생략했다.

실제 테이블은 supabase/migrations가 기준이다. 식별값(user_id, group_id, record_id)은 uuid, 정보 기록의 group_id는 (group_id, owner_id) 복합 외래 키로 같은 주인의 그룹만 참조한다. 파일은 비공개 버킷 `records`(10MB, 지원 형식만)에 저장하고, 파일 정보는 record_file 테이블에 둔다 (기록 1개에 0~10개).

## 구성도 (Supabase DB)

```mermaid
erDiagram
  app_user["사용자"] {
    text user_id "사용자 식별값, 필수"
    text display_name "표시 이름"
    text avatar_url "프로필 사진"
    text email "이메일"
  }
  record_group["그룹 (행성)"] {
    text group_id "그룹 식별값, 필수"
    ref owner_id "소유자, 필수"
    text name "그룹 이름, 필수"
    text color "행성 색상"
    bool is_default "분류 안 된 기록 여부, 필수"
    bool ai_search_excluded "AI 활용 꺼짐(챗봇·MCP 검색 제외), 필수"
  }
  information_record["정보 기록"] {
    text record_id "정보 기록 식별값, 필수"
    ref owner_id "작성자, 필수"
    ref group_id "속한 그룹, 필수"
    ref suggested_group_id "AI 추천 그룹"
    text record_type "기록 형식, 필수"
    text title "제목"
    text information_content "정보 내용"
    text source_url "원문 주소"
    text original_context "원래 맥락"
    text summary "요약본"
    json summary_detail "AI 정리글 양식"
    text status "처리 상태, 필수"
    text collected_from "수집 경로, 필수"
  }
  record_file["기록 파일"] {
    text file_id "파일 식별값, 필수"
    ref record_id "속한 정보 기록, 필수"
    int position "넣은 순서, 필수"
    text original_name "원래 파일 이름, 필수"
    text file_path "Storage 파일 경로, 필수"
  }
  rediscovery_note["재발견 메모 (잠정)"] {
    text note_id "재발견 메모 식별값, 필수"
    ref record_id "대상 정보 기록, 필수"
    text new_meaning_or_use "새로운 의미나 쓰임"
  }
  information_link["정보 연결 (P1)"] {
    text link_id "정보 연결 식별값, 필수"
    ref source_record_id "연결 시작 기록, 필수"
    ref target_record_id "연결 대상 기록, 필수"
    text status "추천 상태, 필수"
  }
  chat_conversation["챗봇 대화"] {
    text conversation_id "대화 식별값, 필수"
    ref owner_id "사용자, 필수"
    text title "첫 질문 앞부분, 필수"
  }
  chat_message["챗봇 메시지"] {
    text message_id "메시지 식별값, 필수"
    ref conversation_id "속한 대화, 필수"
    text role "user 또는 assistant, 필수"
    text content "글, 필수"
    json sources "근거 기록 id 목록"
    ref saved_record_id "기록으로 저장한 chat 기록"
    json report "묶음 분석 보고서"
  }
  user_settings["사용자 설정 (P1)"] {
    ref user_id "사용자, 필수"
    int reminder_period "리마인드 기간"
  }
  app_user ||--o{ record_group : "만든다"
  app_user ||--o{ information_record : "기록한다"
  record_group ||--o{ information_record : "담는다"
  information_record ||--o{ record_file : "파일을 담는다"
  information_record ||--o{ rediscovery_note : "덧붙인다"
  information_record ||--o{ information_link : "연결을 시작한다"
  information_record ||--o{ information_link : "연결 대상이 된다"
  app_user ||--o| user_settings : "설정한다"
  app_user ||--o{ chat_conversation : "묻는다"
  chat_conversation ||--o{ chat_message : "담는다"
```

그룹 테이블 이름은 SQL 예약어 group과 겹치지 않게 record_group으로 한다.

## 사용자 (app_user)
테이블 이름은 Postgres 예약어 user를 피해 app_user로 한다 (그룹의 record_group과 같은 이유).

이메일·구글 로그인(Supabase 인증)한 사용자를 구분한다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| user_id | 글자 | 필수 | Supabase 인증 사용자 id. 이메일을 식별값으로 쓰지 않는다 | user_001 |
| display_name | 글자 | 선택 | 닉네임, 2~12자. 이메일 가입은 가입 때 쓴 닉네임, Google 가입은 구글 이름(name)을 복사. 사용자가 설정에서 변경 가능 | 김우주 |
| avatar_url | 글자 | 선택 | 구글 프로필 사진(picture) 주소 | https://example.com/a.png |
| email | 글자 | 선택 | 로그인 이메일. 알림 채널이 정해진 뒤 필요 없으면 삭제 검토 | user@example.com |

- 가입할 때 인증 정보(Google은 name, picture, email / 이메일 가입은 닉네임, email)를 이 테이블로 복사하는 트리거를 둔다
- Supabase 인증 정보가 바뀔 때는 avatar_url과 email만 다시 복사한다. display_name은 사용자가 바꾼 이름을 지키기 위해 덮어쓰지 않는다
- [확인 필요: 구글 이름이 12자를 넘거나 2자 미만일 때 처리 (잘라서 저장, 그대로 두고 수정할 때만 검사 등)]
- 세 필드 모두 선택 칸. 쓰지 않게 되면 쓰는 곳(웹 화면, 타입)과 같은 PR에서 지운다
- [확인 필요: 구글이 이름을 주지 않았을 때 사이드바에 보일 값] 구글은 이름과 사진을 항상 준다고 보장하지 않는다

## 그룹 (record_group)
기록을 묶는 행성. 이름을 바꿔도 기록은 고치지 않는다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| group_id | 글자 | 필수 | 그룹 식별값 | group_001 |
| owner_id | 참조 | 필수 | 그룹을 만든 사용자 | user_001 |
| name | 글자 | 필수 | 그룹 이름. 사용자가 정한다 | 개발 |
| color | 글자 | 필수 | 행성과 목록 점의 색. blue·orange·purple·pink·green·red·sky 중 하나, '분류 안 된 기록'은 gray (docs/design/tokens.md 1절, packages/shared GROUP_COLORS). 새 그룹은 이 순서로 돌려 가며 정한다 | blue |
| shape | 글자 | 필수 | Space 행성 모양. basic(기본)·ring(고리)·nebula(성운)·earth(지구)·probe(탐사선) 중 하나, 기본값 basic. '분류 안 된 기록'은 nebula (packages/shared GROUP_SHAPES) | basic |
| is_default | 참/거짓 | 필수 | '분류 안 된 기록'이면 참. 사용자마다 1개 | 거짓 |
| ai_search_excluded | 참/거짓 | 필수 | 참이면 'AI 활용 꺼짐' 그룹. 이 그룹의 기록은 웹 챗봇과 MCP 찾기에서 검색하지 않고, 'AI 분석하기'·'다시 분석'·기록 상세 'AI 추천'을 막는다. 기본값 거짓. '분류 안 된 기록'도 설정 가능 | 거짓 |

AI 활용 꺼짐(챗봇·MCP 검색 제외): 기록마다가 아니라 그룹 단위로 설정한다. 자동 가공(글자 추출·원문 조각 벡터), 가공 후 그룹 추천, 연결 추천은 제외 여부와 상관없이 그대로 동작한다. 버튼으로 시작하는 AI 분석과 기록 상세 'AI 추천'은 막는다 (화면 안내 'AI를 활용한 기록 수집이 꺼져 있는 그룹이에요. 챗봇 설정에서 켤 수 있어요.'). 기록을 제외 그룹으로 옮기면 그때부터 검색에서 빠진다.

삭제: 빈 그룹은 바로 삭제. 기록이 있으면 '다른 그룹으로 옮기고 삭제' 또는 '기록까지 모두 삭제'를 사용자가 고른다.

## 정보 기록 (information_record)
사용자가 저장한 정보 하나. 정보 내용과 원래 맥락은 선택이다. 파일 정보는 아래 record_file에 둔다.

제목(title)을 비우면 메모·하이라이트는 첫 줄, URL·영상은 주소로 채워 저장한다. 파일 기록은 빈 제목을 저장하지 않고, 화면에서 첫 파일 이름(확장자 제외)을 보여 준다 (packages/shared `displayRecordTitle`). 저장하면 파일 이름이 '제목1, 제목2'로 바뀌기 때문이다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| record_id | 글자 | 필수 | 정보 기록 식별값 | record_001 |
| owner_id | 참조 | 필수 | 기록한 사용자 | user_001 |
| group_id | 참조 | 필수 | 속한 그룹. 처음 저장하면 '분류 안 된 기록' (저장 창에서 사용자가 고른 그룹. 2순위 저장 창 추천에서는 미리 선택된 추천 그룹을 사용자가 '넣기'로 확정) | group_001 |
| suggested_group_id | 참조 | 선택 | AI가 추천한 그룹. 사용자가 바꿔도 남긴다 | group_002 |
| record_type | 글자 | 필수 | memo(메모), highlight(하이라이트), url, video(영상 링크), file(파일), capture(캡처), chat(챗봇 답변을 기록으로 저장) | url |
| title | 글자 | 선택 | 비우면 메모 첫 줄이나 파일 이름 | 프롬프트 작성 가이드 |
| information_content | 글자 | 선택 | 메모 기록의 본문, 하이라이트 문장. 다른 형식에는 쓰지 않는다 | 맥락, 형식, 판단 기준을 함께 준다 |
| source_url | 글자 | 선택 | URL·영상 링크의 원문, 하이라이트 출처 페이지 | https://example.com/guide |
| original_context | 글자 | 선택 | 화면의 '메모'. 저장할 때 남긴 맥락이나 이유, 기록 상세에서 고치면 자동 저장. '메모에 옮기기'로 AI 분석 요약 3개가 덧붙기도 한다 | 직무교육 실습 중 저장 |
| summary | 글자 | 선택 | AI 분석 결과. 핵심 1줄 + 요약 3개. 'AI 분석하기'·챗봇 요청 때만 만든다. 메모·하이라이트는 만들지 않음. 사용자가 고칠 수 없음 | AI에게 맥락, 형식, 판단 기준을 함께 줘야 한다 |
| summary_detail | JSON | 선택 | AI 정리글 전체 (아래 'AI 정리글 양식'). chat 기록은 근거 기록 id를 sources에 둔다 | (아래 예시) |
| analysis_status | 글자 | 필수 | AI 분석 상태: none(분석 전), analyzing(분석 중), done(분석 완료), failed(분석 실패). 기본값 none, chat 기록은 done | none |
| analyzed_at | 날짜 | 선택 | 마지막 분석 시각. 화면의 'AI 분석 · 11월 27일 23:27' | 2026-11-27 23:27 |
| analyzed_context | 글자 | 선택 | 분석할 때의 메모. 지금 메모에서 이 글과 '메모에 옮기기'로 덧붙인 글을 뺀 나머지가 10자 이상(공백 제외)일 때만 '다시 분석'을 허용한다 | 여러개의 나비 시안 |
| analysis_moved_at | 날짜 | 선택 | '메모에 옮기기'를 누른 시각. 같은 분석은 한 번만 옮긴다. 다시 분석하면 비운다 | 2026-11-27 23:30 |
| status | 글자 | 필수 | 저장·자동 가공(글자 추출 + 원문 조각 벡터) 상태: uploading, queued, processing, done, failed, deleting (삭제 중). AI 분석 상태는 analysis_status | done |
| error_message | 글자 | 선택 | 가공 실패 이유 | 원문을 가져오지 못함 |
| collected_from | 글자 | 필수 | desktop, web, mcp. mcp는 AI 연결로 저장한 기록 (화면 종류 줄 끝 '· AI로 저장') | desktop |
| embedding_model | 글자 | 선택 | 벡터를 만든 모델. Qdrant 재생성 때 확인 | embedding-v1 |
| trashed_at | 날짜 | 선택 | AI(MCP)가 지운 시각. 있으면 사용자 조회 RLS가 숨겨 화면·검색·챗봇에서 사라지고, 30일 뒤 가공 서버가 기록 삭제 절차로 지운다 (2026-11-30 결정. 복구 화면은 아직 없음) | 2026-11-30 10:00 |
| is_favorite | 참/거짓 | 선택 | [확인 필요: MVP 포함 여부] 아직 migration에 없음 | 참 |
| last_viewed_at | 날짜 | 선택 | P1. 블랙홀 기준이 '마지막으로 본 날'이면 필요. 아직 migration에 없음 | 2026-11-26 |

넣은 날은 만든 시각이며 기간 필터의 기준이다.

## 기록 파일 (record_file)
정보 기록에 붙은 파일 하나. 기록 1개에 0~10개, 파일 1개 10MB·기록 합계 50MB까지. 기록을 지우면 함께 지워진다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| file_id | 글자 | 필수 | 파일 식별값 | file_001 |
| record_id | 참조 | 필수 | 속한 정보 기록. (record_id, owner_id) 복합 외래 키로 같은 주인의 기록만 | record_001 |
| owner_id | 참조 | 필수 | 올린 사용자 | user_001 |
| position | 숫자 | 필수 | 사용자가 넣은 순서 1~10. 화면 이름 번호 | 2 |
| original_name | 글자 | 필수 | 올린 파일 이름. 이미지를 줄여 올리면 확장자가 .jpg로 바뀐 이름 | 우주기록 시안.png |
| file_path | 글자 | 필수 | Storage `records` 버킷 안 위치 `user_id/record_id/file_id.확장자` | user_001/record_001/file_001.png |
| file_type | 글자 | 필수 | 확장자 | png |
| file_size | 숫자 | 필수 | 크기 (10MB 이하) | 640KB |

화면 이름 (packages/shared `displayFileName`, 저장하지 않음):
- 기록 제목이 있으면 파일 1개는 '제목', 여러 개는 '제목1', '제목2'… (번호는 position, 붙여 쓰기). 예) '우주기록 시안' + 10개 → '우주기록 시안1' … '우주기록 시안10'
- 기록 제목이 비어 있으면 각 파일의 원래 이름

## 데스크톱 로그인 코드 (desktop_login_code)
데스크톱 앱 로그인용 일회용 코드 (docs/spec/screens/02-login.md 데스크톱 흐름). 웹 서버의 비밀키 클라이언트만 읽고 쓴다 (RLS를 켜고 정책을 두지 않음, anon·authenticated 권한 회수). 한 번 쓰면 지우고, 만료된 행은 새 코드를 발급할 때 지운다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| code_hash | 글자 | 필수 | 일회용 코드의 SHA-256(base64url). 코드 원문은 저장하지 않는다 | 9f86d0… |
| user_id | 참조 | 필수 | 로그인한 사용자 (auth.users, 사용자를 지우면 함께 삭제) | user_001 |
| code_challenge | 글자 | 필수 | 데스크톱이 보낸 PKCE challenge (S256). 교환 때 SHA-256(verifier)와 비교 | E9Melhoa… |
| expires_at | 날짜시간 | 필수 | 발급 후 60초 | 2026-11-29 12:00:60 |
| created_at | 날짜시간 | 필수 | 발급 시각 | 2026-11-29 12:00 |

토큰은 저장하지 않는다. 교환 때 웹 세션과 별개의 새 세션을 발급해 응답으로만 돌려준다.

## 남겨 둔 원문 (record_source_text)

수집앱이 넘긴 영상 자막을 AI 분석·그룹 추천용으로 남겨 두는 곳. 배포된 가공 서버는 유튜브에서 자막을 다시 받을 수 없어, 벡터만 만들고 버리면 영상은 분석할 수 없다. 용량을 아끼려고 다시 가져올 수 없는 글만, 분석이 읽는 길이까지만 넣는다. 기사·웹페이지 원문은 넣지 않는다 (다시 가져올 수 있다).

| 필드 | 형식 | 필수 | 설명 | 예시 |
| --- | --- | --- | --- | --- |
| record_id | UUID | 필수 | 기록 식별값 (기본키). 기록을 지우면 함께 지워진다 | |
| content | 글자 | 필수 | 자막 글. 앞 60,000자까지 (가공 서버 config.ANALYSIS_MAX_CHARS) | |
| created_at | 날짜시간 | 필수 | 남긴 시각 | |

- 가공 서버(service_role)만 읽고 쓴다. RLS를 켜고 정책을 두지 않아 브라우저·수집앱은 읽을 수 없다
- 같은 기록을 다시 가공하면 덮어쓴다

## 비밀키(service_role) 권한
호스팅 Supabase는 새 public 테이블에 비밀키 역할(service_role)의 권한을 자동으로 주지 않는다. 비밀키로 읽거나 쓰는 테이블은 migration에서 필요한 권한만 명시한다. 비밀키로 쓰는 테이블을 새로 만들거나 가공 서버가 새 테이블을 쓰게 되면 권한도 함께 추가한다.

| 테이블 | 권한 | 쓰는 곳 |
| --- | --- | --- |
| information_record | select, update | 가공 서버 (기록 읽기, 처리 상태·추천 그룹·AI 분석 결과 쓰기) |
| record_file | select | 가공 서버 (파일 목록 읽기) |
| record_group | select | 가공 서버 (그룹 추천 후보 읽기) |
| desktop_login_code | select, insert, delete | 웹 서버 (데스크톱 로그인 코드) |
| record_source_text | select, insert, update | 가공 서버 (수집앱이 넘긴 영상 자막 남기기·읽기) |

## AI 정리글 양식
사용자가 'AI 분석하기'(다시 분석)를 누르거나 챗봇으로 기록 분석을 요청하면 가공 서버가 URL, 파일, 캡처, 영상 링크 기록을 이 양식으로 정리해 summary_detail에 저장한다 (저장 때 자동으로 만들지 않는다). 메모·하이라이트는 정리하지 않는다. 파일(여러 개면 모두)의 내용과 메모(original_context, 있으면)를 함께 검토하고, 직군별 관점 없이 일반적인 관점으로 쓴다. 기록 상세에는 핵심 1줄, 요약 3개, 함께 볼 만한 기록(연관 기록)을 보여 준다.

| 항목 | 키 | 내용 | 쓰이는 곳 |
| --- | --- | --- | --- |
| 핵심 1줄 | one_line | 한 문장으로 핵심 | 기록 상세, 목록 미리보기 |
| 요약 | key_points | 3개 | 기록 상세, '메모에 옮기기' |

**예시**

```json
{
  "one_line": "AI에게 맥락, 결과 형식, 판단 기준을 함께 줘야 원하는 답이 나온다",
  "key_points": ["맥락을 먼저 설명", "원하는 결과물의 형식을 지정", "좋고 나쁨의 판단 기준을 제시"]
}
```

- 요약본 벡터는 one_line + key_points를 합친 글로 만든다
- 자료 유형, 이럴 때 다시 보세요, 바로 써먹을 것, 키워드, 관련 직군, 직군 노트는 만들지 않는다 (2026-11-28)

## 재발견 메모 (rediscovery_note) — 잠정
기록에 날짜별로 덧붙이는 새로운 의미나 쓰임. 이전 메모를 덮어쓰지 않는다. UI가 정해지지 않아 필드는 잠정이다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| note_id | 글자 | 필수 | 재발견 메모 식별값 | note_001 |
| record_id | 참조 | 필수 | 메모를 덧붙인 정보 기록 | record_001 |
| new_meaning_or_use | 글자 | [확인 필요] | 새로 발견한 의미나 쓰임 | 다음 팀 프로젝트 기획서에 써먹을 수 있겠다 |

## 정보 연결 (information_link) — P1
두 기록을 잇는 선. AI가 후보를 만들고 사용자가 수락하면 별자리 선이 된다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| link_id | 글자 | 필수 | 연결 식별값 | link_001 |
| source_record_id | 참조 | 필수 | 연결의 한쪽 기록 | record_001 |
| target_record_id | 참조 | 필수 | 연결의 다른 쪽 기록 | record_002 |
| status | 글자 | 필수 | suggested, accepted, rejected | accepted |
| decided_at | 날짜 | 선택 | 수락·거절 시각 | 2026-11-26 |

[확인 필요: 연결에 방향이 있는지. 없다면 A–B와 B–A 중복 저장을 막아야 함]
[확인 필요: 사용자가 직접 연결할 수 있다면 만든 주체 칸 추가]

## 사용자 설정 (user_settings) — P1

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| user_id | 참조 | 필수 | 설정의 주인. 사용자마다 1개 | user_001 |
| reminder_period | 숫자 | 선택 | 블랙홀 기간 [확인 필요: 단위와 기본값] | 30 |

## 기록 삭제 절차
기록 하나를 지울 때 Supabase DB, Qdrant, Storage에 있는 것을 모두 지운다. 세 곳은 한 번에 지울 수 없어서, 중간에 실패해도 남은 것을 찾아 마저 지울 수 있게 아래 순서를 지킨다.

1. 사용자에게 확인 창을 띄운다. 삭제는 되돌릴 수 없다 (휴지통 없음)
2. DB의 status를 deleting으로 바꾼다. 이때부터 화면, 챗봇, MCP 찾기, 연관 기록에서 바로 보이지 않는다
3. Qdrant에서 그 record_id의 벡터를 모두 지운다 (요약본, 원문 조각)
4. Storage 원본 파일을 지운다 (출처 링크 파일이라 이미 지워졌으면 생략)
5. DB에서 기록을 지운다. 재발견 메모와 연결(시작·대상 모두)은 외래 키의 ON DELETE CASCADE로 함께 지워진다

- DB를 마지막에 지우는 이유: DB가 기준 데이터라서, 3·4번이 실패해도 deleting 기록이 남아 있으면 무엇을 마저 지울지 알 수 있다
- 3·4번이 실패하면 deleting 상태로 남기고 주기적으로 다시 시도한다. [확인 필요: 다시 시도하는 주체. 가공 서버의 주기 작업, 웹 서버]
- 가공 중에 지운 경우: 가공 서버는 Qdrant에 저장하기 직전에 기록의 status를 다시 확인하고, deleting이거나 기록이 없으면 저장하지 않고 멈춘다
- 같은 절차를 재사용한다: 기록 상세의 지우기, 그룹을 '기록까지 모두 삭제', 블랙홀의 지우기

## Supabase Storage
- 출처 링크(source_url)가 있는 파일은 가공 성공(done) 후 Storage 원본을 지우고 출처 링크로 본다. 출처 링크가 없는 파일(내 컴퓨터에서 올린 파일, 화면 캡처)은 원본을 유지한다. 가공에 실패한 파일은 지우지 않는다
- [확인 필요: 삭제 후 record_file.file_path를 비울지, 삭제 시각을 따로 남길지]
- 지원 형식: csv, txt, md, jpeg, jpg, png, svg, HTML, PDF. 파일 1개 10MB까지, 기록 1개에 파일 10개·합계 50MB까지
- 경로: `user_id/record_id/file_id.확장자` (record_file 이전에 만든 파일은 `user_id/record_id.확장자`)
- 10MB가 넘는 jpg·png는 올리기 전에 클라이언트가 줄인다: 긴 변 4096px 이하, JPEG로 다시 압축(품질 0.9→0.5 단계). 원본은 사용자 컴퓨터에 남는다. PDF·글 파일은 줄이지 않고 거절
- 메모·하이라이트·URL·영상 링크 기록은 Storage를 쓰지 않는다
- [확인 필요: 파일 경로 규칙]
- [확인 필요: 파일을 보여 주는 방식. 공개 주소, 기한이 있는 서명 주소]

## Qdrant
기록 1개에서 벡터가 여러 개 나온다 (요약본 1개 + 원문 조각 여러 개). 벡터 식별값은 기록 식별값과 다르다.

- 위치: Qdrant Cloud 무료 클러스터 (개발·배포 공용). 주소·키는 환경변수 `QDRANT_URL`·`QDRANT_API_KEY` (가공 서버, 웹 서버)
- 컬렉션: `records` 하나. 요약본·원문 조각을 함께 두고 `vector_kind`로 나눈다. 가공 서버가 처음 쓸 때 만든다 (apps/worker/index/qdrant.py)
- 벡터: OpenAI `text-embedding-3-small`, 1536차원, Cosine. 모델 이름은 웹·가공 서버가 같은 환경변수 `EMBEDDING_MODEL`로 쓰고, 만든 모델은 information_record.embedding_model에 남긴다
- payload 색인(keyword): user_id, record_id, group_id, vector_kind
- 점 id: `uuid5(record_id:vector_kind:file_id:chunk_index)`. 같은 조각을 다시 넣으면 같은 id. 다시 넣을 때는 그 기록·그 종류의 벡터를 먼저 지운다
- 원문 조각 payload에는 file_id(파일 기록일 때)도 넣는다. 글은 넣지 않는다

| payload | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- |
| user_id | 필수 | 내 기록 안에서만 찾도록 거르는 값 | user_001 |
| record_id | 필수 | 벡터가 나온 기록 | record_001 |
| group_id | 필수 | 기록이 속한 그룹. 챗봇·MCP 검색 제외 그룹을 거르는 데 쓴다 | group_001 |
| vector_kind | 필수 | summary, chunk | chunk |
| chunk_index | 선택 | 원문 조각 순서. chunk일 때만 | 3 |

- 요약본 벡터의 재료는 AI 정리글의 one_line + key_points다
- 연관 기록 (기록 상세): 이 기록의 요약본 벡터로 검색해 유사도 0.8 이상 중 점수가 가장 높은 기록 최대 3개를 보여 준다. 자기 자신 제외, user_id 필터 필수. 결과는 DB에서 다시 확인해 없거나 deleting인 기록을 뺀다. 연결(모아보기·별자리)과는 별개이며 챗봇·MCP 검색 제외 설정은 적용하지 않는다
- 원문 조각 글은 저장하지 않는다. 원문 조각 벡터는 관련 기록을 찾는 데만 쓰고, 챗봇 답변은 요약본·하이라이트·메모 글로 만든다
- 다시 만들기: DB 요약본과 Storage 파일로 다시 만든다. URL·영상 링크와 원본을 지운 출처 링크 파일은 원문을 다시 가져와야 하며, 링크가 사라졌으면 원문 조각 벡터는 복구할 수 없다
- [확인 필요: 요약본이 없는 하이라이트·메모의 벡터 재료]
- 웹 챗봇과 MCP 찾기는 ai_search_excluded가 참인 그룹의 기록을 결과에서 뺀다
- 제외 방식: 검색할 때 ai_search_excluded가 참인 그룹 id 목록을 조건으로 넘겨 group_id가 그 목록에 있는 벡터를 뺀다. 제외를 켜고 끌 때는 Qdrant를 고치지 않는다
- group_id 갱신: 가공 서버는 저장 직전 DB의 현재 group_id를 읽어 넣는다. 웹 서버는 기록의 그룹을 바꾸거나 그룹 삭제 시 기록을 옮길 때 그 record_id의 벡터 group_id를 함께 갱신한다

## 챗봇 대화 (chat_conversation)
물어보기 대화 목록 (screens/08-chat.md, 2026-11-30 결정: 계정 데이터로 저장해 어느 기기에서나 보인다). 웹 서버가 로그인한 사용자 세션(RLS, 본인 행만)으로 읽고 쓴다. 사용자를 지우면 함께 지운다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| conversation_id | 글자 | 필수 | 대화 식별값 | conv_001 |
| owner_id | 참조 | 필수 | 사용자 | user_001 |
| title | 글자 | 필수 | 첫 질문 앞부분 (목록 제목) | 지난주 회의 메모 찾아줘 |
| created_at | 날짜시간 | 필수 | 만든 시각 | 2026-11-30 10:00 |
| updated_at | 날짜시간 | 필수 | 마지막 메시지 시각 (목록 정렬, 'n분 전') | 2026-11-30 10:05 |

## 챗봇 메시지 (chat_message)
대화 하나의 질문·답. (conversation_id, owner_id)로 대화를 참조해 남의 대화에 붙지 않는다. 대화를 지우면 함께 지운다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| message_id | 글자 | 필수 | 메시지 식별값 | msg_001 |
| conversation_id | 참조 | 필수 | 속한 대화 | conv_001 |
| owner_id | 참조 | 필수 | 사용자 | user_001 |
| role | 글자 | 필수 | user(질문) 또는 assistant(답) | assistant |
| content | 글자 | 필수 | 질문이나 답의 글 | '회의 메모' 기록이에요… |
| sources | JSON | 필수 | 답의 근거 기록 id 목록 (출처 카드, 최대 3개). 질문은 빈 배열 | ["record_001"] |
| saved_record_id | 참조 | 선택 | '기록으로 저장'으로 만든 chat 기록 (답만). 대화를 다시 열어도 '기록으로 저장됨'이 보인다. 그 기록을 지우면 null. 화면이 바꿀 수 있는 칸은 이것뿐 | record_009 |
| report | JSON | 선택 | 묶음 분석 보고서 (아래 '묶음 분석 보고서 양식'). 보고서로 답했을 때만. 다시 연 대화에서도 '새 창으로 보기'·복사에 쓴다 | (아래 예시) |
| created_at | 날짜시간 | 필수 | 만든 시각 | 2026-11-30 10:05 |

**묶음 분석 보고서 양식** ('이번 주 기록 분석해줘'·'제품 기획 그룹 정리해줘', 2026-11-30 결정: 개수·목록·낱말은 서버가 계산하고 요약·다음에 해 볼 것만 AI가 쓴다)

| 키 | 내용 |
| --- | --- |
| title | 창 제목 (예: 이번 주 기록 정리) |
| intro | 소개 한 줄 |
| overview | 한눈에 보기 줄 (기록 n개 · 그룹 n곳, 가장 많이 넣은 그룹, 메모를 남긴 기록 수 · 메모가 없는 기록 수) |
| groups | 그룹별 목록 `[{ name, count, items: ['제목 — 메모 앞부분'] }]` (그룹당 5개까지) |
| words | 자주 나온 낱말 `[{ word, count }]` (2번 이상, 5개까지) |
| key · points | 요약 창의 핵심 1줄 · 요약 3개 (AI) |
| next | 다음에 해 볼 것 (AI, 2~3개) |

**챗봇 답 기록 (record_type chat)**: '기록으로 저장'을 누르면 웹 서버가 만든다. 제목 `우주먼지 답변 · {질문 앞 20자}`, 그룹 '분류 안 된 기록', collected_from web, status done(가공 서버를 부르지 않음), analysis_status done, summary = 답 첫 줄, summary_detail `{ one_line: 첫 줄, key_points: '·'로 시작하는 줄(최대 3개), sources: 근거 기록 id, report: 보고서(있을 때) }`. Qdrant에 넣지 않는다 (챗봇이 예전 자기 답을 근거로 다시 쓰지 않게, 2026-11-30 결정). '저장 취소'는 기록 삭제 절차로 지운다

## 연결 키 (ai_connect_key)
AI 연결(MCP) 키 (docs/spec/screens/11-settings.md, 2026-11-30 결정). 계정마다 5개까지. 키 원문(`sl_` + 영문·숫자 20자)은 만들 때 한 번만 보여 주고 sha256 해시만 저장한다. 폐기는 행 삭제이고 그 키로 연결한 AI는 다음 요청부터 바로 거절된다. 사용자를 지우면 함께 지운다.

| 필드 | 타입 | 필수 | 설명 | 예시값 |
| --- | --- | --- | --- | --- |
| key_id | 글자 | 필수 | 키 식별값 | key_001 |
| owner_id | 참조 | 필수 | 사용자 | user_001 |
| name | 글자 | 필수 | 키 이름 (1~40자, 비우면 '연결 키 n') | 회사 노트북 |
| key_hash | 글자 | 필수 | 키 원문의 sha256 (unique) | 9f2c… |
| created_at | 날짜시간 | 필수 | 만든 시각 (화면 '만든 날') | 2026-11-29 10:00 |
| last_used_at | 날짜시간 | 선택 | MCP로 마지막에 쓴 시각. 없으면 화면 '사용 전' | 2026-11-30 09:00 |

권한: 사용자는 본인 키 조회·만들기·폐기(RLS). MCP 서버(웹 서버의 비밀키)는 해시로 찾기와 last_used_at 갱신만.

**MCP 서버의 데이터 권한**: MCP 요청에는 로그인 세션이 없어 웹 서버가 비밀키로 읽고 쓴다(정보 기록 insert·update, 30일 정리용 delete). RLS를 쓰지 않으므로 apps/web/src/app/api/mcp/_lib/store.ts의 모든 조회가 owner_id를 직접 건다. 'AI 활용 꺼짐' 그룹의 기록은 읽거나 저장·수정·삭제하지 않는다.

**'분류 안 된 기록'은 끌 수 없다**: record_group에 `not (is_default and ai_search_excluded)` 제약 (챗봇 설정에서 보이되 고를 수 없음, 2026-11-30).

## 관계
- 사용자 1명 → 그룹 여러 개, 정보 기록 여러 개
- 그룹 1개 → 정보 기록 여러 개. 정보 기록은 그룹 하나에만 속한다
- 정보 기록 1개 → 재발견 메모 여러 개, 정보 연결 여러 개, 기록 파일(record_file) 0~10개, Qdrant 벡터 여러 개
- 사용자 1명 → 사용자 설정 0~1개 (P1)
- 사용자 1명 → 챗봇 대화 여러 개, 대화 1개 → 메시지 여러 개
- 사용자 1명 → 연결 키 0~5개
