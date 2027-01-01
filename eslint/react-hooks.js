import reactHooks from 'eslint-plugin-react-hooks'

export default [
  {
    name: 'react-hooks/project',
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-hooks/exhaustive-deps': 'error',
      'react-hooks/void-use-memo': 'error',
      // React Compiler не участвует в сборке.
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/config': 'off',
      'react-hooks/gating': 'off',
    },
  },
]
