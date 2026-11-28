---
name: fsd-slice
description: 웹(apps/web)에 FSD 규칙대로 새 슬라이스(views·widgets·features·entities)나 shared 컴포넌트를 만든다. "/fsd-slice features auth-by-email", "로그인 기능 슬라이스 만들어줘", "새 화면 폴더 만들어줘" 같은 요청에 사용.
---

# FSD 슬라이스 만들기

규칙 원문: `.claude/rules/web-fsd.md`. 인자: `<층> <슬라이스 이름> [컴포넌트 이름]` (예: `features auth-by-email EmailLoginForm`).

## 1. 층과 이름 확인
- 층은 `views`, `widgets`, `features`, `entities`, `shared` 중 하나. 무엇을 하는 코드인지로 고른다
  - 화면 하나 → views / 여러 기능을 묶은 화면 조각 → widgets / 사용자 동작 하나 → features / 기록·그룹·사용자 같은 개체 → entities / 업무와 무관한 공통 → shared
- 층이 애매하면 두 후보와 이유를 보여 주고 사용자에게 고르게 한다
- 슬라이스 이름은 kebab-case, 컴포넌트 이름은 PascalCase. 컴포넌트 이름을 안 주면 슬라이스 이름에서 만든다 (`auth-by-email` → `AuthByEmail`, views는 `LoginPage`처럼 `Page`를 붙임)

## 2. 겹치는 것 찾기
- `apps/web/src/<층>/`에 같은·비슷한 이름이 있는지 찾는다. 있으면 새로 만들지 말고 그 슬라이스에 더할지 묻는다
- shared 컴포넌트는 `apps/web/src/shared/ui`와 `packages/ui`(데스크톱과 공용)를 먼저 찾는다

## 3. 뼈대 만들기
```
apps/web/src/<층>/<슬라이스>/
  ui/<컴포넌트>.tsx      export function <컴포넌트>() { ... }
  index.ts               export { <컴포넌트> } from './ui/<컴포넌트>';
```
- 상태·훅은 `model/useXxx.ts`, 서버 액션·요청은 `api/xxx.ts`, 도우미는 `lib/xxx.ts`. 필요할 때만 만든다
- shared는 슬라이스 없이 `shared/ui/<컴포넌트>.tsx` 한 파일
- views를 만들면 `app/<경로>/page.tsx`는 views만 불러 렌더한다:
  ```tsx
  import { LoginPage } from '@/views/login';
  export default LoginPage;
  ```

## 4. 화면 근거 적기
- 해당 화면을 시안(`docs/design/spacelog-prototype.html`, 로그인은 `spacelog-login.html`)과 `docs/spec/screens/`에서 찾아 문구·상태를 맞춘다. 시안 HTML은 `__bundler` 묶음이라 필요하면 풀어서 본다
- 색·크기는 `apps/web/src/app/globals.css` 토큰 클래스(`bg-panel`, `rounded-window`, `h-control-lg` 등)로. 없는 값은 토큰 추가를 먼저 검토

## 5. 점검
- [ ] 파일명 = 컴포넌트명(PascalCase), 이름 있는 export
- [ ] `any` 없음, 인라인 `style` 없음
- [ ] 다른 슬라이스는 `index.ts`로만, 같은 층 다른 슬라이스·위 층 import 없음
- [ ] `npx eslint apps/web/src`로 확인 (FSD import 규칙·any·style을 에러로 잡는다)

만든 파일 목록을 보여 준다. 커밋은 사용자가 요청할 때만 한다.
