// Flat ESLint config migrated from legacy .eslintrc.cjs
import js from '@eslint/js';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';

export default [
  // Ignore legacy config file if reintroduced accidentally
  { ignores: ['.eslintrc.cjs'] },
  js.configs.recommended,
  // React recommended config transformed for flat usage
  {
    files: ['**/*.{ts,tsx,jsx,js}'],
    plugins: { react },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: { ...react.configs.recommended.rules }
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parser: tsParser },
    plugins: { '@typescript-eslint': tsPlugin, 'react-hooks': reactHooks },
    rules: {
      ...tsPlugin.configs['recommended'].rules,
      ...reactHooks.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off',
      // TypeScript already checks undefined identifiers; silence noisy rule
      'no-undef': 'off',
      // Rely on TS instead of prop-types
      'react/prop-types': 'off',
      // Allow console for now (can switch to 'warn')
      'no-console': 'off',
      // Relax while refactoring large code
  '@typescript-eslint/no-explicit-any': 'off',
  // Ignore unused vars if prefixed with _ (intentional)
  '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }]
    }
  },
  // Prettier turns off formatting rules
  prettier,
  // Global environment settings (browser + node)
  {
    files: ['**/*.{ts,tsx,js,jsx,cjs,mjs}'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        window: 'readonly',
        document: 'readonly',
        navigator: 'readonly',
        setTimeout: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly'
      }
    }
  },
  // Config files override (allow require, node style)
  {
    files: ['**/{vite,tailwind,vitest,drizzle}.config.{ts,js,cjs,mjs}','scripts/**/*.{js,ts}'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off'
    }
  },
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module'
    },
    settings: { react: { version: 'detect' } },
    linterOptions: { reportUnusedDisableDirectives: true }
  }
];
