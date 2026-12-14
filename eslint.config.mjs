import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

// Next 16 ships native flat configs; the old FlatCompat bridge crashed on a circular plugin reference.
const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      // React Compiler advice. Tools set state in effects on purpose: reading localStorage, the clock or
      // browser APIs after mount keeps server and client HTML identical (no hydration errors).
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: false,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^(_|ignore)',
        },
      ],
    },
  },
  {
    // Link prefetching rendered whole pages on the server for every link in view and ran the site out of
    // memory (11 Dec 2026). Use src/components/Link.tsx, which turns prefetching off unless asked.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/Link.tsx'],
    rules: {
      'no-restricted-imports': ['error', { paths: [{ name: 'next/link', message: 'Import Link from src/components/Link instead: it turns prefetching off (see the note in that file).' }] }],
    },
  },
  {
    ignores: ['.next/', 'public/engines/', 'packages/mcp/dist/', 'next-env.d.ts', 'src/migrations/', 'src/payload-types.ts', 'src/payload-generated-schema.ts'],
  },
]

export default eslintConfig
