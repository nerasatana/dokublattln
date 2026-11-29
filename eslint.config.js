// ESLint (flat config): JavaScript recommendations, the classic React hook rules, Prettier handles formatting.
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';

export default [
  { ignores: ['dist/', 'data/', 'daten/', 'node_modules/', 'coverage/'] },

  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Allowed: unused arguments before a used one (e.g. (_, value) => …) and fields left out on purpose
      // with a rest copy (const { file, ...rest } = item)
      'no-unused-vars': [
        'error',
        { args: 'after-used', argsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true },
      ],
    },
  },

  // Frontend (browser)
  {
    files: ['client/**/*.{js,jsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },

  // Server, scripts and tooling (Node)
  {
    files: ['server/**/*.js', 'scripts/**/*.js', '*.config.js'],
    languageOptions: { globals: globals.node },
  },

  // Shared code runs in both; so do the tests (Node, and a simulated browser for the frontend)
  {
    files: ['shared/**/*.js', 'test/**/*.{js,jsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },

  // Last: switch off rules that would fight with Prettier's formatting
  prettier,
];
