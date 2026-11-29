## 2026-11-28

### 오늘 한 일
- 시안 프로토타입 v2를 docs/design/spacelog-prototype-v2.html로 올리고 이슈 #54에 반영 내용 공유 (#55)
- 화면정의서를 docs/screen-definition/screen-definition-v1.md·html로 정리해 올림, 이미지 경로 images/로 수정 (#64)
- 로고 시안 여러 방향 제작 후 팀 공유 페이지로 비교, 로고 G1으로 확정
- 로고 G1 파일 세트(docs/design/logo/: 웹·데스크톱 아이콘, OG, 구글 로그인용, README)와 decisions.md 결정 2줄 추가 (#76)
- 로고 적용 이슈 발행: 데스크톱 아이콘·`<Logo />` 컴포넌트 #78(hgy), 웹 파비콘·아이콘·OG·로고 자리 #79(lys)

### 막힌 곳
- 데스크톱 설치 파일(.exe, .dmg) 아이콘 연결은 빌드 도구 미정(docs/tasks/dev-a-desktop.md A1) → 빌드 도구 결정 필요 (#78에 기록)

### 다음 할 일
- #78·#79 진행 상황 확인, 로고가 잘못 쓰이면 docs/design/logo/README.md 기준으로 안내
- 챗봇 담당(docs/design-ab-result.md '챗봇: jhw 담당') 작업 시작 전 docs/spec/screens/08-chat.md, features/f09-chat.md 확인

## 2026-11-29

### 오늘 한 일
- AI 연결(MCP) 화면 시안 49장을 private/mcp-connect/mcp-connect.html로 만들고 팀 공유 링크(아티팩트)와 채팅 문구 준비: A 키 방식(개발할 안, A-1 휴지통/A-2 권한), B 로그인 방식(예비안)
- 시안에서 정한 것: 연결 AI는 Claude(웹·데스크톱)·Claude Code만, 'AI로 저장'은 종류 줄 끝 글자, '분류 안 된 기록'은 읽지 않을 그룹에서 제외, 주의 색(노랑 #ffd60a) 새로 추가
- develop 변경을 받고 로컬 package-lock.json 변경을 되돌려 정리
- 로고 적용 이슈 #78(hgy)·#79(lys) 닫힘 확인

### 막힌 곳
- AI 연결 방향 결정 대기: A-1·A-2 선택, 휴지통을 실제로 만들지, 주의 색 추가 (시안 페이지 '팀 논의할 것') → 팀 논의 필요
- 서버 주소·키 헤더 이름·키 최대 개수가 정해지지 않아 시안에 `{서버 주소}`, `{헤더 이름}`, `{최대 개수}`로 비워 둠 (docs/spec/features/f10-mcp.md [확인 필요]) → 개발자(lys) 확인 필요

### 실패한 접근
- 시안을 손으로 새로 그림(private/mcp-connect/mcp-connect.html 첫 버전) → 계정 설정 카드·챗봇 설정 창·로그인 화면이 기존 시안(docs/design/spacelog-prototype.html)과 달라 폐기, 기존 시안을 띄워 새 부분만 끼워 넣고 찍는 방식으로 바꿈
- 화면 찍는 스크립트를 build.py로 두고 불러옴 → `ImportError: cannot import name 'svg' from 'build'` (설치된 build 패키지와 이름이 겹침, scratchpad build2.py:7) → slbuild.py로 이름 바꿔 해결

### 다음 할 일
- 시안 공유 링크를 Share 메뉴에서 팀에 공유하고 채팅 문구 올리기, 받은 의견으로 시안 고치기
- 방향이 정해지면 docs/spec/screens/11-settings.md, features/f10-mcp.md, docs/open-questions.md, docs/glossary.md('AI 연결')·decisions.md 반영 여부를 팀과 정하기
- 개발자가 요청한 '이미지 2배'가 어떤 이미지인지 확인 (로고는 SVG·크기별 파일이 이미 있음, 웹 행성·캐릭터 이미지는 저장소에 파일로 없음)
