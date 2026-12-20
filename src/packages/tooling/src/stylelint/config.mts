import { fileURLToPath } from 'node:url';
import type { Config } from 'stylelint';
import plugins from './plugin.mjs';

export type StylelintConfigOptions = {
  /** Absolute path, or a path relative to the consuming project's Stylelint config. */
  tokensFile: string;
};

export default function getStylelintConfig({ tokensFile }: StylelintConfigOptions): Config {
  return {
    extends: [fileURLToPath(import.meta.resolve('stylelint-config-standard-scss'))],
    plugins,
    rules: {
      'selector-class-pattern': [
        '^[a-z][a-z0-9]*(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?$',
        {
          message: 'Expected class selector to be kebab-case BEM (block__element--modifier)',
        },
      ],
      'media-feature-range-notation': 'prefix',
      'property-no-vendor-prefix': [
        true,
        {
          ignoreProperties: ['/text-size-adjust$/'],
        },
      ],
      'value-keyword-case': [
        'lower',
        {
          ignoreProperties: ['/font/'],
        },
      ],
      'scss/at-function-pattern': '^_?[a-z][a-z0-9-]*$',
      'at-rule-empty-line-before': null,
      'habsum/atomic-class-enforcer': true,
      'habsum/single-block-per-file': true,
      'habsum/require-spacing-function': true,
      'habsum/token-use-enforcer': [
        true,
        {
          tokensFile,
        },
      ],
      'habsum/bem-block-matches-filename': true,
      'habsum/theme-token-parity': [
        true,
        {
          tokensFile,
        },
      ],
      'habsum/theme-token-order': [
        true,
        {
          tokensFile,
        },
      ],
      'selector-max-type': 0,
    },
  };
}
