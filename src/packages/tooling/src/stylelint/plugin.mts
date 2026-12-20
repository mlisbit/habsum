import single_block_per_file from './rules/single-block-per-file.mjs';
import require_spacing_function from './rules/require-spacing-function.mjs';
import token_use_enforcer from './rules/token-use-enforcer.mjs';
import bem_block_matches_filename from './rules/bem-block-matches-filename.mjs';
import theme_token_parity from './rules/theme-token-parity.mjs';
import theme_token_order from './rules/theme-token-order.mjs';
import atomic_class_enforcer from './rules/atomic-class-enforcer.mjs';

export default [
  single_block_per_file,
  require_spacing_function,
  token_use_enforcer,
  bem_block_matches_filename,
  theme_token_parity,
  theme_token_order,
  atomic_class_enforcer,
];
