// electron-vite가 main 빌드에 넣는 값 (apps/desktop/.env*의 MAIN_VITE_*, .env.example 참고)
interface ImportMetaEnv {
  /** 배포된 웹 주소. 설치본이 로그인·저장에 쓴다 */
  readonly MAIN_VITE_WEB_URL?: string;
}
