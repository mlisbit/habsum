import { readFileSync } from 'node:fs';
import type { ESLint } from 'eslint';
import exclusiveBemBlock from './rules/exclusive-bem-block.mjs';
import noComputedClassname from './rules/no-computed-classname.mjs';

const { version } = JSON.parse(
  readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
) as { version: string };

const plugin: ESLint.Plugin = {
  meta: {
    name: '@habsum/tooling',
    version,
  },
  rules: {
    'exclusive-bem-block': exclusiveBemBlock,
    'no-computed-classname': noComputedClassname,
  },
};

export default plugin;
