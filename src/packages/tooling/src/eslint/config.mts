import type { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import plugin from './plugin.mjs';

const config: Linter.Config[] = [
  {
    name: '@habsum/tooling/typescript',
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: { habsum: plugin },
    rules: {
      'habsum/exclusive-bem-block': 'error',
      'habsum/no-computed-classname': 'error',
    },
  },
];

export default config;
