import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'coverage', 'fixtures', 'reference'] },

  // TypeScript sources and configs: strict, type-aware rules.
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.strictTypeChecked],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },

  // React hooks rules apply wherever hooks may live; refresh rules to components.
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest']],
  },
  {
    files: ['src/**/*.tsx'],
    extends: [reactRefresh.configs.vite],
  },

  // AGENTS.md rule 1: engines are pure. No UI, storage, DOM or wall clock.
  {
    files: ['src/engines/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-*', 'dexie', 'papaparse', 'recharts', '@visx/*'],
              message: 'Engines are pure TS: no UI, storage or parsing libraries.',
            },
            {
              group: ['**/components/**', '**/storage/**', '**/adapters/**'],
              message: 'Engines must not depend on components, storage or adapters.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB', 'fetch'].map(
          (name) => ({ name, message: 'Engines are pure: no DOM, storage or I/O.' }),
        ),
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: 'Engines must not read the clock: pass `now` as an argument.',
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'Engines must not read the clock: pass `now` as an argument.',
        },
        {
          selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message: 'Engines must be deterministic: no Math.random().',
        },
      ],
    },
  },

  // Node scripts (tools/, eslint config itself).
  {
    files: ['**/*.{js,mjs}'],
    extends: [js.configs.recommended],
    languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: globals.node },
    rules: { 'no-new-func': 'error' },
  },

  // PocketBase migrations run in PocketBase's own JS engine, not Node (server/, D28).
  {
    files: ['server/pb_migrations/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { migrate: 'readonly', Collection: 'readonly', Record: 'readonly', $app: 'readonly' },
    },
  },
);
