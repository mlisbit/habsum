import { fileURLToPath } from 'node:url';
import getStylelintConfig from '@habsum/tooling/stylelint/config';

export default getStylelintConfig({
  tokensFile: fileURLToPath(import.meta.resolve('@habsum/ui/styles/tokens')),
});
