// TanStack уже регистрирует @typescript-eslint и подключает project: true.
const banComments = (expectError) => [
  'error',
  {
    'ts-ignore': true,
    'ts-nocheck': true,
    'ts-expect-error': expectError,
    minimumDescriptionLength: 10,
  },
]

export default [
  {
    name: 'type-safety/sources',
    files: ['src/**/*.{ts,tsx}'],
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-unsafe-type-assertion': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        {
          assertionStyle: 'as',
          objectLiteralTypeAssertions: 'never',
          arrayLiteralTypeAssertions: 'never',
        },
      ],
      '@typescript-eslint/no-floating-promises': ['error', { ignoreVoid: false }],
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: true }],
      '@typescript-eslint/ban-ts-comment': banComments(true),
    },
  },
  {
    name: 'type-safety/negative-tests',
    files: ['src/shared/api/__tests__/contract.types.ts'],
    rules: { '@typescript-eslint/ban-ts-comment': banComments('allow-with-description') },
  },
]
