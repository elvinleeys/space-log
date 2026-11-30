# SPACELOG 디자인 토큰

값은 `docs/design/spacelog-prototype.html` 기준입니다. 쓰는 방법과 규칙은 `design.md`에 있습니다.

## 1. 색

### 바탕·면·글자

| 이름 | 값 | 쓰는 곳 |
|---|---|---|
| 바탕 | `#000000` | 앱 바탕, Space 우주 |
| 떠 있는 창 | `rgba(37,37,39,0.78)` + `saturate(180%) blur(20px)` | 목록 창, 상단바 |
| 패널 | `rgb(30,30,32)` | 기록 넣기 창, 챗봇, 그룹 창, 기록 상세 |
| 패널 테두리 | `rgba(255,255,255,0.12)` | 패널, 카드 |
| 입력칸 테두리 | `rgba(255,255,255,0.16)` · 포커스 `#2997ff` | 검색, 제목, 그룹 줄 |
| 덮개 | `rgba(0,0,0,0.4)` + `blur(4px)` | 기록 넣기 창 바깥 |
| 빈 상태 어둡게 (Space) | `radial-gradient(ellipse 34% 20% at 50% 50%, rgba(0,0,0,.88) 0%, rgba(0,0,0,.7) 55%, rgba(0,0,0,0) 100%), rgba(0,0,0,.5)` | N2·N6 |
| 글자 | `#ffffff` | 기본 |
| 보조 글자 | `#cccccc` (`--color-body-muted`) | 설명, 날짜 |
| 비활성 글자 | `#7a7a7a` | 꺼진 버튼, 0개 그룹 |
| 강조 (버튼) | `#0066cc` | 기록 넣기, 넣기, 주요 버튼 |
| 포커스 링 | `#0071e3` | 키보드 포커스 |
| 링크 (다크) | `#2997ff` | 링크 |
| 오류 글자 | `#ff9f8f` | 오류 안내 |
| 주의 | 아이콘 `#ffd60a` · 면 노랑 10% · 글자 `#ffe28a` | 키 복사 안내 (AI 연결 시안 2026-11-29에서 추가, 확정 전) |
| 토스트 면 | `#ffffff` · 글자 `#1d1d1f` | 토스트 |

### 그룹 색 7가지와 회색

| 이름 | 에셋 이름 | light (글자·점·선) | base | 행성 이미지 필터 |
|---|---|---|---|---|
| 파랑 | blue | `#8fb4ff` | `#2f6fe0` | 없음 |
| 주황 | orange | `#ffb07a` | `#c2561f` | `hue-rotate(175deg) saturate(1.3)` |
| 보라 | purple | `#c4a8ff` | `#7a4fd6` | `hue-rotate(55deg) saturate(1.2)` |
| 분홍 | pink | `#ff8fcf` | `#b8327f` | `hue-rotate(115deg) saturate(1.2)` |
| 초록 | green | `#6fdcaa` | `#1f7a55` | `hue-rotate(-75deg) saturate(1.2)` |
| 빨강 | red | `#ff8f7a` | `#c2402a` | `hue-rotate(150deg) saturate(1.6)` |
| 하늘 | sky | `#7fe3ff` | `#0d7490` | `hue-rotate(-20deg) saturate(1.4)` |
| 회색 | gray | `#cfd6e6` | `#3d4456` | `grayscale(0.6)` — 분류 안 된 기록 전용, 성운 모양만 |

## 2. 글자

글꼴: **Pretendard Variable** (없으면 Pretendard → 시스템 글꼴). Google 버튼만 Roboto 500. 굵기는 400 · 600만 씁니다.

| 이름 | 굵기 / 크기 / 줄 높이 | 자간 | 쓰는 곳 |
|---|---|---|---|
| display-lg | 600 / 40px / 1.10 | 0 | — |
| tagline | 600 / 21px / 1.19 | 0.231px | 창 제목, 빈 상태 제목 |
| body-strong | 600 / 17px / 1.24 | -0.374px | 카드 제목, 버튼 |
| body | 400 / 17px / 1.47 | -0.374px | 본문, 빈 상태 설명 |
| caption-strong | 600 / 14px / 1.29 | -0.224px | 강조 작은 글자 |
| caption | 400 / 14px / 1.43 | -0.224px | 보조 글, 토스트 |
| fine-print | 400 / 12px / 1.0 | -0.12px | 뱃지, 숫자 |
| 로고 SPACELOG | 600 / 21px | 0.08~0.18em | 목록 창 머리 |

## 3. 간격

| 이름 | 값 | 쓰는 곳 |
|---|---|---|
| 화면 가장자리 | 24px (1100px 미만 12~16px) | 목록 창, 기간 바, 하단 버튼 |
| 창 안쪽 | 16px | 기록 넣기, 챗봇 |
| 카드 안쪽 | 20px | ④ 카드 |
| 항목 간격 | 8 / 12 / 16px | 버튼 줄, 카드 사이 |
| 하단 버튼에서 창까지 | 84px | 기록 넣기 창, 챗봇 창 |
| 토스트 | 기간 선택창 아래 12px | 토스트 |

## 4. 모서리

| 이름 | 값 |
|---|---|
| 창·패널 | 18px |
| 카드 | 14px |
| 입력칸·그룹 줄 | 12px |
| 작은 칩 | 9px |
| 버튼·알약·토스트 | 9999px (토스트 22px) |
| 아이콘 버튼·행성 썸네일 | 50% |

## 5. 그림자·블러

| 이름 | 값 | 쓰는 곳 |
|---|---|---|
| 그림자 | `rgba(0,0,0,0.22) 3px 5px 30px` | 떠 있는 창, 토스트만 |
| 블러 | `saturate(180%) blur(20px)` | 떠 있는 창 |

## 6. 모션 시간

| 이름 | 시간 · 곡선 | 쓰는 곳 |
|---|---|---|
| 누름 | `scale(0.95)` · 200ms `cubic-bezier(0.25,0.1,0.25,1)` | 버튼, 칩 |
| 투명도 전환 | 200ms | 토스트 나타남·사라짐, 창 |
| 토스트 유지 | 약 2.4초 (이번 주 안내는 X로 닫을 때까지) | 토스트 |
| AI 추천 중 | 약 1.3초 | 기록 넣기 ①④ |
| 메모 자동 저장 | 입력 멈춘 뒤 0.7초 | 기록 상세 |
| 점 3개 로딩 | 1.2s 반복, 점마다 0.16s 늦게 | 로딩 |
| Space 착륙 | 약 800ms | 행성 누름 |
| 버튼 말풍선 | 2.2초 뒤 사라짐 | 선택 없이 그룹 이동 등 |

### 물어보기 빛무리 (파일 없음, 코드로 그림)

| 층 | 크기 | 색 | 움직임 |
|---|---|---|---|
| 바깥 빛 | 버튼 원(34px)보다 사방 14px 큼 | `radial-gradient(circle, rgba(255,255,255,.5) 0%, rgba(255,255,255,.16) 38%, transparent 70%)` | 3.2s ease-in-out 반복 · 크기 0.86 ↔ 1.12, 투명도 0.75 ↔ 1 |
| 안쪽 빛 | 원 안쪽 10px 들어간 크기 | `radial-gradient(circle, #fff 0%, rgba(255,255,255,.85) 35%, transparent 72%)` | 2.1s ease-in-out 반복 · 같은 크기·투명도 변화 |
| 반짝이 6개 | 2~3px 점 · 그림자 `0 0 6px 1px rgba(255,255,255,.9)` | `#ffffff` | 전체가 14s에 한 바퀴 회전, 점마다 1.6s + 0.25s×순서로 깜빡임(크기 0.3 ↔ 1, 투명도 0 ↔ 1) |

반짝이 위치(px, x·y·크기·시작 지연 s): (8,10,3,0) (36,8,2,0.7) (40,30,3,1.3) (12,36,2,1.9) (24,2,2,2.4) (4,24,2,0.4)

## 7. 화면 폭 기준

| 폭 | 형식 |
|---|---|
| 1280px 미만 | Space에서 그룹 창을 열면 목록 창 자동 접힘 |
| 1100px 미만 | 모바일 형식: 상단바 + 사이드바, 챗봇 폭 400px |
| 760px 미만 | 창이 화면 가득, 기록 넣기·물어보기는 페이지 |

## 8. 아이콘 (Lucide)

개발은 lucide-react의 같은 이름을 씁니다. 파일은 따로 두지 않습니다. 크기 12~20px, 다크에서 흰색 투명도 0.6~0.85.

arrow-left · arrow-right · arrow-up · arrow-up-right · calendar · check · chevron-down · chevron-left · chevron-right · circle · circle-alert · clock · cloud · code-xml · copy · corner-down-right · corner-up-left · download · ellipsis · external-link · eye · eye-off · file-text · house · image · inbox · info · layers · link · link-2 · mail · mail-check · merge · message-square-plus · minus · paperclip · pen-line · pencil · plus · rotate-ccw · rotate-cw · search · send · settings · sparkle · sparkles · square-arrow-out-up-right · sticky-note · trash-2 · upload · user-round · wifi-off · x · zoom-in (54개)

숨긴 기능에만 쓰여서 뺀 것: orbit(리마인드), waypoints(모아보기), rocket(탐사선)

## 9. 미정

- ‘AI 요약’처럼 새로 생기거나 이름이 정해지지 않은 뱃지·문구: 미정
- AI 추천 버튼, AI 분석, 챗봇 답·보고서 형식: 미결 (화면정의서 5절)
