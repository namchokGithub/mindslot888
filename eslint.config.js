import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  {
    ignores: ['dist/**', 'coverage/**', 'node_modules/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  // Boundary 1: engine/ may only import seedrandom, simple-statistics, decimal.js, and relative files
  {
    files: ['src/engine/**/*.ts'],
    ignores: ['src/engine/**/*.test.ts', 'src/engine/**/*.bench.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react-*',
                'pixi.js',
                'pixi.js/*',
                '@pixi/*',
                'gsap',
                'gsap/*',
                'echarts',
                'echarts/*',
                'zustand',
                'zustand/*',
                'dexie',
                'comlink',
                'zod',
                'i18next',
                '@/*',
                '../app/*',
                '../features/*',
                '../rendering/*',
                '../services/*',
                '../workers/*',
                '../stores/*',
                '../storage/*',
                '../shared/*',
                '../../app/*',
                '../../features/*',
                '../../rendering/*',
                '../../services/*',
                '../../workers/*',
                '../../stores/*',
                '../../storage/*',
                '../../shared/*',
              ],
              message:
                'src/engine/ must remain pure TypeScript and may only import seedrandom, simple-statistics, decimal.js, and its own files.',
            },
          ],
        },
      ],
    },
  },
  // Boundary 2: outside src/engine/, import the engine only through engine/index.ts
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/engine/*',
                '!@/engine/index',
                '!@/engine/index.ts',
                '../engine/*',
                '!../engine/index',
                '../../engine/*',
                '!../../engine/index',
                '../../../engine/*',
                '!../../../engine/index',
              ],
              message: 'Import from the engine only through @/engine (engine/index.ts).',
            },
          ],
        },
      ],
    },
  },
  // Boundary 3: rendering/ never imports engine/rng
  {
    files: ['src/rendering/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['seedrandom', 'seedrandom/*', '@/engine/rng*', '**/engine/rng*'],
              message:
                'src/rendering/ receives finished outcomes and must never import RNG modules.',
            },
          ],
        },
      ],
    },
  },
  // Boundary 4: features/ never imports dexie or storage/database
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'dexie',
                '@/storage/*',
                '../storage/*',
                '../../storage/*',
                '../../../storage/*',
                '@/engine/*',
                '!@/engine/index',
              ],
              message:
                'src/features/ must access storage through services and engine only through @/engine.',
            },
          ],
        },
      ],
    },
  },
  // Boundary 5: shared/ never imports features/
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/features/*',
                '../features/*',
                '../../features/*',
                '../../../features/*',
                '@/engine/*',
                '!@/engine/index',
              ],
              message: 'src/shared/ must never import from src/features/.',
            },
          ],
        },
      ],
    },
  },
  // Page text lives in src/app/i18n/, where a missing translation fails the type check
  {
    files: ['src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...[
          'Literal[value=/[\u0E00-\u0E7F]/]',
          'JSXText[value=/[\u0E00-\u0E7F]/]',
          'TemplateElement[value.raw=/[\u0E00-\u0E7F]/]',
        ].map((selector) => ({
          selector,
          message: 'Put UI text in src/app/i18n/ and read it with getMessages().',
        })),
      ],
    },
  },
);
