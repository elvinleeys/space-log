# SPACELOG 화면 대응표

시안(`docs/design/spacelog-prototype.html`) 화면 ↔ 화면정의서(`docs/screen-definition/screen-definition.md`) F-번호 ↔ 캡처 ↔ 쓰이는 에셋입니다.

- 캡처는 `docs/screen-definition/images/`에 있습니다. PC 1440px는 접미사 없음, 모바일 390px는 `-390`. 모바일 형식(F-25)은 390 한 장만 있습니다.
- 에셋은 `docs/design/assets/`에 있습니다. 파일 이름에 배율 표시(`@2x`)는 붙이지 않습니다.

## 1. 화면 ↔ F-번호 ↔ 캡처

| 시안 화면 | F-번호 | 캡처 (PC / 모바일) | 쓰이는 에셋 |
|---|---|---|---|
| 목록 창 (List) | F-01 | `f01-list.jpg` / `f01-list-390.jpg` | 행성 썸네일 (basic 원형 자르기, ring·nebula·earth·probe) |
| 목록 창 접힌 상태 | F-01 | `f01-fold.jpg` / 없음 (모바일은 사이드바) | — |
| 목록 창 (Space) | F-01 | `f01-space.jpg` / `f01-space-390.jpg` | 행성 전체, 캐릭터 |
| 기간 바 | F-03 | `f03-bar.jpg`, `f03-custom.jpg` / `-390` | — |
| 검색 | F-04 | `f04-list.jpg`, `f04-empty.jpg`, `f04-space.jpg` / `-390` | — |
| 그룹 관리 | F-05 | `f05-new.jpg`, `f05-menu.jpg`, `f05-pick.jpg`, `f05-space.jpg` / `-390` | 행성 (새 그룹 모양 고르기) |
| List 목록 | F-06 | `f06-all.jpg`, `f06-group.jpg` / `-390` | 행성 썸네일 |
| 체크와 일괄 동작 | F-07 | `f07-check.jpg`, `f07-move.jpg`, `f07-delete.jpg`, `f07-space.jpg` / `-390` | — |
| 분류 안 된 기록 카드 | F-08 | `f08-list.jpg`, `f08-space.jpg` / `-390` | planet-nebula-gray |
| Space 보기 | F-09 | `f09-space.jpg` / `-390` | 행성 전체, 캐릭터 23장 |
| 그룹 창 | F-10 | `f10-panel.jpg`, `f10-detail.jpg` / `-390` | 행성 |
| 기록 상세 | F-11 | `f11-detail.jpg`, `f11-link.jpg` / `-390` | — |
| 그룹 바꾸기 | F-13 | `f13-group.jpg` / `-390` | — |
| AI 분석 | F-14 | `f14-busy.jpg`, `f14-result.jpg` / `-390` | — |
| 돌아가기 띠 | F-15 | `f15-banner.jpg` / `-390` | — |
| 기록 삭제 | F-16 | `f16-delete.jpg` / `-390` | — |
| 기록 넣기 ① | F-17 | `f17-add-1.jpg` / `-390` | — |
| 기록 넣기 ② | F-17 | `f17-add-2.jpg` / `-390` | — |
| 기록 넣기 ③ | F-17 | `f17-add-3.jpg` / `-390` | — |
| 기록 넣기 ④ (추천) | F-17 | `f17-add-4.jpg`, `f17-memo-4.jpg` / `-390` | — |
| 물어보기 버튼 | F-18 | `f18-btn.jpg` / `-390` | 빛무리는 코드로 그림 (tokens.md 6절) |
| 챗봇 창 | F-19 | `f19-list.jpg`, `f19-new.jpg`, `f19-input.jpg` / `-390` | — |
| 챗봇 답 | F-20 | `f20-answer.jpg` / `-390` | — |
| 긴 답 새 창으로 보기 | F-21 | `f21-reader.jpg` / `-390` | — |
| 자주 묻는 질문 | F-22 | `f22-faq.jpg` / `-390` | — |
| 챗봇 설정 | F-23 | `f23-chatset.jpg` / `-390` | — |
| 설정 · 계정 | F-24 | `f24-account.jpg` / `-390` | Google 로고 (`docs/design/logo/`) |
| 모바일 형식 | F-25 | `f25-top.jpg`, `f25-side.jpg`, `f25-period.jpg`, `f25-search.jpg` (390만) | — |
| 로그인 · 로그아웃 | F-26 | 시안 `spacelog-login.html` | Google 로고 |
| 빈 상태 N1~N8 | 0-7 | `n1-list.jpg` ~ `n8-space.jpg` / `-390` | 행성 (N2·N6·N8) |

## 2. 에셋

jpg는 투명하지 않아 배경을 `#000000`(검정)으로 채웠습니다. webp·png는 배경이 투명합니다.

- 행성 jpg는 배경이 붙은 사진인 기본(basic)과 그 색별만 있습니다. 고리·성운·지구·탐사선은 배경이 투명한 그림이라 jpg를 만들지 않았습니다(검정 배경이 붙으면 시안과 달라짐). 지구는 사진을 둥글게 자른 것이 아니라 투명 배경 그림입니다.

### planets/ (62개: webp 27 · png 27 · jpg 8)

**모양별 정리**

| 모양 | 원본 픽셀 | 이미지 배경 | 시안에서 쓰는 방법 | 화면 표시 크기 | 형식 |
|---|---|---|---|---|---|
| 기본 basic | 1672×941 | 있음 (우주 배경이 붙은 직사각형 사진) | 가운데를 공 모양으로 잘라 씀 (아래 표) | Space 지름 약 70~240px, 썸네일 20~28px | webp · png · jpg |
| 고리 ring | 922×614 | 투명 | 몸통은 basic을 공 모양으로 자른 것, 그 위에 고리 그림을 겹침 (몸통 지름의 약 2배 폭) | Space 고리 포함 폭 약 140~480px | webp · png |
| 성운 nebula | 640×640 | 투명 | 그대로 씀 (분류 안 된 기록은 gray) | Space 약 70~240px | webp · png |
| 지구 earth | 640×640 | 투명 (사진을 둥글게 자른 것이 아님) | 그대로 씀, 색 필터 없음 | Space 약 70~240px | webp · png |
| 탐사선 probe | 828×390 | 투명 | 그대로 씀, 색 필터 없음 | Space 폭 약 70~240px | webp · png |

- jpg는 배경이 붙은 기본(basic)과 그 색별 8개만 있습니다. 배경이 `#000000`(검정)입니다. 투명 그림은 jpg로 만들면 검정 배경이 붙어 시안과 달라져서 만들지 않았습니다.
- **basic과 basic-blue는 같은 이미지입니다** (기본 원본이 파랑).
- 색별 파일: `planet-{basic·ring·nebula}-{blue·orange·purple·pink·green·red·sky}`. 회색은 `planet-nebula-gray`만 (분류 안 된 기록 전용).
- 고리·성운·지구·탐사선은 원본이 1024px보다 작아 원본 크기 그대로입니다. 표시 크기는 Space 카메라 거리에 따라 바뀌어 범위로 적었습니다.

**공 모양 자르기 (planet-basic, 배경 붙은 사진)**

| 곳 | 자르는 방법 |
|---|---|
| Space (3D) | 원본에서 정사각형을 잘라 지름 256px 원으로 깎아 씁니다. 정사각형 한 변 = 원본 폭 ÷ 2.3 = **727px**, 왼쪽 위치 = 원본 폭 × 0.637 ÷ 2.3 = **463px**, 위쪽 위치 = (1 − 원본 폭 ÷ (2.3 × 원본 높이)) × 0.62 × 원본 높이 = **약 133px**. 원 반지름 127px(256px 캔버스). 그룹 색 필터는 자른 뒤 입힘 |
| 썸네일·List (CSS) | `border-radius: 50%; background-color: #000; background-image: url(planet-basic.png); background-size: 230% auto; background-position: 49% 62%;` + 그룹 색 `filter` |

### characters/ (46개)

모두 원본 크기, `.webp`·`.png` 두 가지(배경 투명). 왼쪽을 향한 모습은 오른쪽 그림을 좌우로 뒤집어 씁니다(따로 파일 없음). Space에서 화면 표시 높이 약 90~140px.

| 이름 | 상태 |
|---|---|
| astronaut-front-stand · side-stand · back-stand | 서기 (앞 · 옆 · 뒤) |
| astronaut-front-walk-a/b · side-walk-a/b · back-walk-a/b | 걷기 2장 교대 |
| astronaut-front-fly · side-fly · back-fly | 날기 (비스듬히) |
| astronaut-front-fly-straight · back-fly-straight | 곧게 날기 |
| astronaut-front-fly-start | 앞으로 날기 시작할 때 0.6초 |
| astronaut-front-stop | 앞모습으로 날다 멈출 때 0.5초 |
| astronaut-front-fly-tilt-1 · 2 · 3 | 앞모습 대각선 비행 (약 · 중 · 강) |
| astronaut-back-tilt-1 · 2 · 3 · 4 | 뒷모습 걷기 ↔ 날기 전환 |

### 파일로 만들지 않은 것

- Lucide 아이콘: 이름만 `tokens.md` 8절 (lucide-react 사용)
- 물어보기 빛무리: 코드로 그리는 움직임이라 값만 `tokens.md` 6절
- Space 우주 배경·별: 코드로 그림
- 로고·Google 로고: `docs/design/logo/`에 있음
