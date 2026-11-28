---
paths:
  - "apps/web/src/**"
---
# 웹 코드 구조 규칙 (FSD)

## 층
`apps/web/src/` 아래 층은 위에서 아래로만 import한다. 아래 층은 위 층을 모른다.

| 층 | 하는 일 | 예 |
| --- | --- | --- |
| app | Next 라우팅(page·layout·route·loading·error·not-found) + 전역 스타일·프로바이더. 라우트 파일은 views를 불러 렌더만 한다 | `app/login/page.tsx`, `app/globals.css` |
| views | 화면 하나 (FSD의 pages층. Next가 `src/pages`를 Pages Router로 보므로 이름을 views로 씀) | `views/login` |
| widgets | 여러 기능을 묶은 화면 조각 | `widgets/list-panel` |
| features | 사용자 동작 하나 (저장, 로그인, 그룹 이동 등) | `features/auth-by-email` |
| entities | 업무 개체와 그 표시 (기록, 그룹, 사용자) | `entities/record` |
| shared | 업무와 무관한 공통: `ui/`(버튼·입력칸), `lib/`, `api/`(Supabase·worker 연결, 서버 전용), `config/` | `shared/ui/Button.tsx` |

- 빈 층·빈 슬라이스는 미리 만들지 않는다. 첫 파일이 생길 때 만든다
- 서버 전용 코드(`server-only`)는 `shared/api`에 둔다. Supabase SDK를 import하는 곳은 `shared/api/supabase/server.ts` 하나뿐이다 (루트 CLAUDE.md)
- 데스크톱과 웹이 함께 쓰는 컴포넌트는 `packages/ui`, 공통 타입·수집 함수는 `packages/shared`

## 슬라이스와 세그먼트
- entities·features·widgets·views는 슬라이스(kebab-case 폴더)로 나눈다. 안쪽은 세그먼트 `ui/`, `model/`(상태·훅·타입), `api/`(서버 액션·요청), `lib/`(도우미)
- 슬라이스 밖으로는 `index.ts`(public API)에 내보낸 것만 쓴다. `@/features/auth-by-email`은 되고 `@/features/auth-by-email/ui/EmailLoginForm`은 안 된다
- 같은 층의 다른 슬라이스는 import하지 않는다. 함께 써야 하면 아래 층으로 내리거나 위 층(widgets·views)에서 조합한다
- 자기 슬라이스 안은 상대 경로(`../model/useLogin`), 다른 층은 `@/` 별칭
- shared는 슬라이스 없이 세그먼트로 바로 나눈다. `@/shared/ui/Button`처럼 파일까지 import해도 된다

## 네이밍
- 컴포넌트는 PascalCase이고 파일명은 컴포넌트명과 같다: `ui/EmailLoginForm.tsx` → `export function EmailLoginForm`
- 파일 하나에 내보내는 컴포넌트는 하나. default export 대신 이름 있는 export (Next 라우트 파일만 default)
- 훅은 `useXxx.ts`, 그 밖의 파일(유틸·상수·서버 액션·타입)은 camelCase: `model/loginSchema.ts`, `api/signIn.ts`
- Next 예약 파일은 Next 이름 그대로: `page.tsx`, `layout.tsx`, `route.ts`, `loading.tsx`, `error.tsx`, `not-found.tsx`

## 금지 (ESLint가 에러로 막음)
- `any` 타입. 모르는 값은 `unknown`으로 받고 좁혀서 쓴다
- 인라인 `style` 속성. Tailwind 클래스와 `app/globals.css` 디자인 토큰만 쓴다. 토큰에 없는 값은 globals.css에 토큰을 추가하거나 임의값 클래스(`w-[464px]`)를 쓴다
- 위 층 import, 같은 층 다른 슬라이스 import, 다른 슬라이스 내부 파일 import

## 화면 근거
- 배치·문구·상태는 시안 `docs/design/spacelog-prototype.html`, `docs/design/spacelog-login.html`과 `docs/spec/screens/`를 따른다
- 새 슬라이스는 `/fsd-slice` 스킬로 만든다
