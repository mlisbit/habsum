import config from '@habsum/tooling/eslint/config';

export default [
  { ignores: ['**/node_modules/**', '**/dist/**', 'build/**', '.cache/**', 'public/**'] },
  ...config,
];
