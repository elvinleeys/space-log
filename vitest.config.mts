import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

// 루트에서 `npm run test`를 돌릴 때 쓴다.
// 데스크톱은 '@' 경로 별칭이 renderer를 가리켜 자기 설정(apps/desktop/vitest.config.mts)으로 돌리고, 나머지는 웹 별칭(apps/web/src)으로 돌린다
export default defineConfig({
  test: {
    projects: [
      'apps/desktop/vitest.config.mts',
      {
        resolve: {
          alias: { '@': resolve(import.meta.dirname, 'apps/web/src') },
        },
        test: {
          name: 'shared-web',
          include: ['packages/**/*.test.ts', 'apps/web/**/*.test.ts'],
        },
      },
    ],
  },
});
