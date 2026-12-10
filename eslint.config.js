import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['dist/', 'data/', 'daten/', 'node_modules/', 'coverage/'] },

  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      // Allowed: unused arguments before a used one ((_, value) => …) and fields left out via rest copy
      '@typescript-eslint/no-unused-vars': [
        'error',
        { args: 'after-used', argsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      // Arrow functions only; methods of classes and objects stay as they are
      'no-restricted-syntax': [
        'error',
        { selector: 'FunctionDeclaration', message: 'Use an arrow function: const name = (…) => …' },
        {
          selector:
            'FunctionExpression:not(MethodDefinition > .value, Property[method=true] > .value, Property[kind=/^[gs]et$/] > .value)',
          message: 'Use an arrow function: (…) => …',
        },
      ],
    },
  },

  {
    files: ['client/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },

  {
    files: ['server/**/*.ts', 'scripts/**/*.ts', '*.config.{ts,js}'],
    languageOptions: { globals: globals.node },
  },

  {
    files: ['shared/**/*.ts', 'test/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },

  // Last: switch off rules that would fight with Prettier
  prettier,
);
