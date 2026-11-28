// 공통 ESLint 규칙: JS 권장 + TypeScript 권장. 포맷(띄어쓰기·따옴표 등)은 Prettier가 맡으므로 겹치는 규칙은 끈다.
// Next.js 설치 후 apps/web 전용 규칙(eslint-config-next)은 여기에 추가한다.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

// apps/web FSD 층 규칙 (.claude/rules/web-fsd.md). 아래 층은 위 층을 import할 수 없고, 같은 층의 다른 슬라이스도 import할 수 없다
const WEB_LAYERS = [
  'shared',
  'entities',
  'features',
  'widgets',
  'views',
  'app',
];
const SLICED = ['entities', 'features', 'widgets', 'views'];
const webLayerRule = (layer) => {
  const upper = WEB_LAYERS.slice(WEB_LAYERS.indexOf(layer) + 1);
  const patterns = [
    ...upper.map((l) => ({
      group: [`@/${l}`, `@/${l}/**`],
      message: `${layer} 층은 위 층(${l})을 import할 수 없습니다 (FSD)`,
    })),
    // 다른 슬라이스는 index.ts(public API)로만: @/features/login 은 되고 @/features/login/ui/LoginForm 은 안 됨
    {
      group: SLICED.map((l) => `@/${l}/*/**`),
      message:
        '다른 슬라이스의 내부 파일 대신 슬라이스 index.ts로 import하세요 (FSD public API)',
    },
  ];
  if (SLICED.includes(layer))
    patterns.push({
      group: [`@/${layer}/*`],
      message: `같은 층(${layer})의 다른 슬라이스는 import할 수 없습니다. 자기 슬라이스 안은 상대 경로를 쓰세요 (FSD)`,
    });
  return {
    files: [`apps/web/src/${layer}/**/*.{ts,tsx}`],
    rules: { 'no-restricted-imports': ['error', { patterns }] },
  };
};

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/dist/**',
      '**/out/**',
      '**/build/**',
      'survey/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  // 웹: 인라인 style 금지 (Tailwind 클래스와 globals.css 토큰만)
  {
    files: ['apps/web/src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='style']",
          message:
            '인라인 style 대신 Tailwind 클래스와 globals.css 토큰을 쓰세요',
        },
      ],
    },
  },
  ...WEB_LAYERS.map(webLayerRule),
  prettier,
);
