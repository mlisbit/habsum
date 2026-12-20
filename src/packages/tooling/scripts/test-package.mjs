import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const directory = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
const consumer = mkdtempSync(join(tmpdir(), 'habsum-tooling-consumer-'));
const npm = (args, cwd = consumer, capture = false) =>
  execFileSync('npm', args, {
    cwd,
    encoding: 'utf8',
    stdio: capture ? 'pipe' : 'inherit',
    env: {
      ...process.env,
      npm_config_cache: join(consumer, '.npm-cache'),
      npm_config_update_notifier: 'false',
    },
  });
const write = (name, contents) => writeFileSync(join(consumer, name), contents);

try {
  const [packed] = JSON.parse(
    npm(['pack', '--json', '--pack-destination', consumer], directory, true),
  );
  const files = new Set(packed.files.map(({ path }) => path));
  assert(files.has('dist/LICENSE'));
  for (const [subpath, targets] of Object.entries(manifest.exports)) {
    for (const target of Object.values(targets)) {
      assert(files.has(target.slice(2)), `Missing public export ${subpath}: ${target}`);
    }
  }
  for (const file of files) {
    assert(file === 'package.json' || file.startsWith('dist/'), `Unexpected package file: ${file}`);
    assert(!/\.(?:test|spec)\./.test(file), `Test file shipped in the package: ${file}`);
  }
  assert(!Object.keys(manifest.dependencies).some((name) => name.startsWith('@habsum/')));
  write(
    'package.json',
    JSON.stringify(
      {
        name: 'habsum-tooling-isolated-consumer',
        private: true,
        type: 'module',
        devDependencies: {
          '@habsum/tooling': `file:${join(consumer, packed.filename)}`,
          ...Object.fromEntries(
            ['eslint', 'stylelint', 'typescript', '@types/node'].map((name) => [
              name,
              require(`${name}/package.json`).version,
            ]),
          ),
        },
      },
      null,
      2,
    ),
  );
  npm(['install', '--ignore-scripts', '--no-audit', '--no-fund']);
  write(
    'eslint.config.js',
    "import config from '@habsum/tooling/eslint/config';\nexport default config;\n",
  );
  write(
    'stylelint.config.mjs',
    `
import { fileURLToPath } from 'node:url';
import getStylelintConfig from '@habsum/tooling/stylelint/config';
export default getStylelintConfig({ tokensFile: fileURLToPath(new URL('./tokens.scss', import.meta.url)) });
`,
  );
  write(
    'tokens.scss',
    `
html[data-theme='dark'] { --text-color: #eee; --border-radius-m: 4px; }
html[data-theme='light'] { --text-color: #111; --border-radius-m: 4px; }
`,
  );
  write(
    'Good.tsx',
    '// exclusive-bem-block: portable-card\nexport const Card = () => <div className="portable-card" />;\n',
  );
  write(
    'Computed.tsx',
    'const variant = "large"; export const Card = () => <div className={`card--${variant}`} />;\n',
  );
  write('Foreign.tsx', 'export const Other = () => <div className="portable-card__body" />;\n');
  mkdirSync(join(consumer, 'styles'));
  write('styles/_functions.scss', '@function spacing($step) { @return $step * 4px; }\n');
  write(
    'styles/_portable-card.scss',
    "@use 'functions';\n\n.portable-card {\n  display: flex;\n  gap: functions.spacing(2);\n  border-radius: var(--border-radius-m);\n}\n",
  );
  write('styles/_invalid-card.scss', '.invalid-card { color: #fff; padding: 3px; }\n');
  write(
    'config-check.mts',
    `
import type { Linter } from 'eslint';
import type { Config } from 'stylelint';
import eslintPlugin from '@habsum/tooling/eslint';
import eslintConfig from '@habsum/tooling/eslint/config';
import stylelintPlugins from '@habsum/tooling/stylelint';
import getStylelintConfig, { type StylelintConfigOptions } from '@habsum/tooling/stylelint/config';
const configs: Linter.Config[] = eslintConfig;
const options: StylelintConfigOptions = { tokensFile: './tokens.scss' };
const config: Config = getStylelintConfig(options);
console.log(eslintPlugin, configs, stylelintPlugins, config);
`,
  );
  write(
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
        strict: true,
        noEmit: true,
        skipLibCheck: false,
      },
      include: ['config-check.mts'],
    }),
  );
  npm(['exec', '--', 'tsc']);
  write(
    'smoke.mjs',
    `
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import stylelint from 'stylelint';
import plugin from '@habsum/tooling/eslint';
import getStylelintConfig from '@habsum/tooling/stylelint/config';
assert.equal(plugin.meta.name, '@habsum/tooling');
assert.equal(plugin.meta.version, ${JSON.stringify(manifest.version)});
for (const name of ${JSON.stringify(Object.keys(manifest.exports).map((name) => '@habsum/tooling/' + name.slice(2)))}) {
  assert('default' in await import(name), name);
}
const eslint = new ESLint();
const jsResults = await eslint.lintFiles(['Good.tsx', 'Computed.tsx', 'Foreign.tsx']);
assert.equal(jsResults.find(({ filePath }) => filePath.endsWith('/Good.tsx')).errorCount, 0);
assert(jsResults.find(({ filePath }) => filePath.endsWith('/Computed.tsx')).messages
  .some(({ ruleId }) => ruleId === 'habsum/no-computed-classname'));
assert(jsResults.find(({ filePath }) => filePath.endsWith('/Foreign.tsx')).messages
  .some(({ ruleId }) => ruleId === 'habsum/exclusive-bem-block'));
const validStyles = await stylelint.lint({ files: 'styles/_portable-card.scss' });
assert.equal(validStyles.errored, false, JSON.stringify(validStyles.results.map(({ warnings }) => warnings)));
const invalidStyles = await stylelint.lint({ files: 'styles/_invalid-card.scss' });
assert.equal(invalidStyles.errored, true);
const rules = invalidStyles.results[0].warnings.map(({ rule }) => rule);
assert(rules.includes('habsum/token-use-enforcer'), JSON.stringify(rules));
assert(rules.includes('habsum/require-spacing-function'), JSON.stringify(rules));
// Validate theme consistency against the consuming project's token file.
const cssConfig = getStylelintConfig({ tokensFile: fileURLToPath(new URL('./tokens.scss', import.meta.url)) });
const tokens = readFileSync('tokens.scss', 'utf8');
const parityConfig = { plugins: cssConfig.plugins, rules: {
  'habsum/theme-token-parity': [true, { tokensFile: './tokens.scss' }],
  'habsum/theme-token-order': [true, { tokensFile: './tokens.scss' }],
} };
const validTokens = await stylelint.lint({ code: tokens, codeFilename: fileURLToPath(new URL('./tokens.scss', import.meta.url)), config: parityConfig });
assert.equal(validTokens.errored, false, JSON.stringify(validTokens.results.map(({ warnings }) => warnings)));
const badTokens = tokens.replace("html[data-theme='light'] { --text-color: #111; --border-radius-m: 4px; }", "html[data-theme='light'] { --text-color: #111; }");
writeFileSync('broken-tokens.scss', badTokens);
const invalidTokens = await stylelint.lint({ files: 'broken-tokens.scss', config: {
  plugins: cssConfig.plugins,
  rules: { 'habsum/theme-token-parity': [true, { tokensFile: './broken-tokens.scss' }] },
} });
assert.equal(invalidTokens.errored, true);
assert(invalidTokens.results[0].warnings.some(({ rule }) => rule === 'habsum/theme-token-parity'));
await assert.rejects(import('@habsum/tooling/stylelint/lib/tokens-config'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
console.log('All public exports, ESLint ownership checks, Stylelint rules, token configuration and declarations passed.');
`,
  );
  execFileSync(process.execPath, ['smoke.mjs'], { cwd: consumer, stdio: 'inherit' });
  console.log(
    `Verified @habsum/tooling@${manifest.version}: ${files.size} package files, ${Object.keys(manifest.exports).length} public entry points.`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
