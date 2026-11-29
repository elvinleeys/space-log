// electron-vite가 main 빌드에 넣는 값 (빌드할 때 환경변수 MAIN_VITE_*)
interface ImportMetaEnv {
  /** 웹 주소를 바꿔 빌드할 때만 쓴다. 없으면 src/main/auth/web.ts의 배포 주소 */
  readonly MAIN_VITE_WEB_URL?: string;
}
