// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from 'eslint-plugin-storybook'
import simpleImportSort from 'eslint-plugin-simple-import-sort'

// @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'
import eslintConfigPrettier from 'eslint-config-prettier/flat'
import reactHooks from 'eslint-plugin-react-hooks'
import pluginRouter from '@tanstack/eslint-plugin-router'
import pluginQuery from '@tanstack/eslint-plugin-query'

import architecture from './eslint/architecture.js'
import typeSafety from './eslint/type-safety.js'

export default [
  {
    ignores: [
      'eslint.config.js',
      'prettier.config.*',
      'commitlint.config.*',
      'scripts/**',
      '.husky/**',
      'dist/**',
      'storybook-static/**',
    ],
  },
  ...tanstackConfig, // React Hooks
  {
    plugins: { 'react-hooks': reactHooks, 'simple-import-sort': simpleImportSort },
    rules: reactHooks.configs.recommended.rules,
  }, // TanStack Router
  ...pluginRouter.configs['flat/recommended'], // TanStack Query
  ...pluginQuery.configs['flat/recommended'], // Игнорим генерируемое дерево роутов
  {
    ignores: ['src/routeTree.gen.ts', 'coverage/**', 'build/**', '.storybook/**'],
  },
  // Prettier — последним
  eslintConfigPrettier,
  {
    rules: {
      // сортировка import'ов
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            // 1) side-effect imports (кроме стилей)
            ['^\\u0000(?!.*\\.(css|scss|sass|less|styl)$)'],

            // 2) react first, затем остальные пакеты
            ['^react$', '^react-dom$', '^react/', '^@?\\w'],

            // 3) FSD алиасы (от базового к верхнему слою)
            ['^@/app(/.*)?$'],
            ['^@/pages(/.*)?$'],
            ['^@/entities(/.*)?$'],
            ['^@/shared(/.*)?$'],
            ['^@/features(/.*)?$'],
            ['^@/widgets(/.*)?$'],

            // 4) любые прочие @/...
            ['^@/(?!shared/|entities/|features/|widgets/|pages/|app/).*'],

            // 5) относительные импорты
            ['^\\.\\.(?!/?$)', '^\\.\\./?$'],
            ['^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],

            // 6) импорты ассетов
            ['^.+\\.(png|jpe?g|gif|svg|webp|ico)$'],

            // 7) стили (и обычные, и module)
            ['^.+\\.(css|scss|sass|less|styl)$', '^\\u0000.*\\.(css|scss|sass|less|styl)$'],
          ],
        },
      ],

      // сортировка export'ов
      'simple-import-sort/exports': 'error',

      // важно: выключаем потенциальные конфликтующие правила
      'sort-imports': 'off',
      'import/order': 'off',
    },
  },

  ...storybook.configs['flat/recommended'],
  ...architecture,
  ...typeSafety,
]
