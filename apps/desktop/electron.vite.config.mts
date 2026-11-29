import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // 공유 패키지는 TS 소스라 main 번들에 함께 넣는다 (밖에 두면 실행 때 읽지 못한다)
  main: { build: { externalizeDeps: { exclude: ['@space-log/shared'] } } },
  preload: {},
  renderer: {
    resolve: {
      alias: { '@': resolve(import.meta.dirname, 'src/renderer/src') },
    },
    plugins: [react(), tailwindcss()],
  },
});
