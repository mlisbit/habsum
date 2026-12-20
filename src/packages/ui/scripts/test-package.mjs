import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const directory = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
const consumer = mkdtempSync(join(tmpdir(), 'habsum-ui-consumer-'));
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
const installedVersion = (name) => {
  // Sass exposes its entry point but keeps package.json behind its exports map.
  if (name === 'sass') {
    return JSON.parse(readFileSync(join(dirname(require.resolve(name)), 'package.json'), 'utf8'))
      .version;
  }
  return require(`${name}/package.json`).version;
};

try {
  // npm pack runs prepack, so this tests exactly what a normal publish would ship.
  const [packed] = JSON.parse(
    npm(['pack', '--json', '--pack-destination', consumer], directory, true),
  );
  const paths = new Set(packed.files.map(({ path }) => path));
  assert(paths.has('dist/LICENSE'));
  assert(paths.has('dist/style.css'));
  for (const [subpath, target] of Object.entries(manifest.exports)) {
    for (const file of typeof target === 'string' ? [target] : Object.values(target)) {
      assert(paths.has(file.slice(2)), `Missing export ${subpath}: ${file}`);
    }
  }
  for (const path of paths) {
    assert(
      path === 'package.json' ||
        path === 'README.md' ||
        path.startsWith('dist/') ||
        (path.startsWith('src/styles/') && path.endsWith('.scss')),
      `Unexpected package file: ${path}`,
    );
  }
  assert(!Object.keys(manifest.dependencies).some((name) => name.startsWith('@habsum/')));
  assert(!manifest.dependencies.react && !manifest.dependencies['react-dom']);
  assert(manifest.peerDependencies.react && manifest.peerDependencies['react-dom']);

  const modules = Object.entries(manifest.exports)
    .filter(([, target]) => typeof target === 'object')
    .map(([subpath]) => `@habsum/ui/${subpath.slice(2)}`);
  write(
    'package.json',
    JSON.stringify(
      {
        name: 'habsum-ui-isolated-consumer',
        private: true,
        type: 'module',
        dependencies: {
          '@habsum/ui': `file:${join(consumer, packed.filename)}`,
          react: installedVersion('react'),
          'react-dom': installedVersion('react-dom'),
        },
        devDependencies: Object.fromEntries(
          ['typescript', 'vite', 'sass', '@types/react', '@types/react-dom'].map((name) => [
            name,
            installedVersion(name),
          ]),
        ),
      },
      null,
      2,
    ),
  );
  npm(['install', '--ignore-scripts', '--no-audit', '--no-fund']);
  const consumerRequire = createRequire(join(consumer, 'package.json'));
  const installed = JSON.parse(
    readFileSync(join(consumer, 'node_modules/@habsum/ui/package.json'), 'utf8'),
  );
  assert.equal(installed.version, manifest.version);
  const uiRequire = createRequire(consumerRequire.resolve('@habsum/ui/components/Button'));
  assert.equal(consumerRequire.resolve('react'), uiRequire.resolve('react'));
  assert.equal(consumerRequire.resolve('react-dom'), uiRequire.resolve('react-dom'));

  write(
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
        skipLibCheck: false,
      },
      include: ['main.tsx'],
    }),
  );
  write(
    'main.tsx',
    `
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@habsum/ui/components/Button';
import { Input } from '@habsum/ui/components/Input';
import { Toggle } from '@habsum/ui/components/Toggle';
import { BarGraph, type BarGraphData } from '@habsum/ui/components/graphs/BarGraph';
import { classBuilder, type ClassMap } from '@habsum/ui/utils/class-builder';
import { ModalProvider } from '@habsum/ui/contexts/modal';
import { ToastProvider } from '@habsum/ui/contexts/toast';
import { syncTheme } from '@habsum/ui/theme';
import '@habsum/ui/style.css';
${modules.map((name, i) => `import * as api${i} from '${name}';`).join('\n')}
console.log(${modules.map((_, i) => `Object.keys(api${i})`).join(', ')});
const data: BarGraphData = { example: { value: 2, top: 5, hoverLabel: 'Example' } };
const classes: ClassMap = { consumer: true, inactive: false };
function App() {
  const [checked, setChecked] = useState(false);
  return <ModalProvider><ToastProvider>
    <Button type="primary" text="Save" icon="check" className={classBuilder(classes, 'example')} />
    <Input aria-label="Name" />
    <Toggle checked={checked} onChange={setChecked} />
    <BarGraph data={data} />
  </ToastProvider></ModalProvider>;
}
syncTheme('light');
createRoot(document.getElementById('root')!).render(<App />);
`,
  );
  write(
    'index.html',
    '<html><body><div id="root"></div><script type="module" src="/main.tsx"></script></body></html>',
  );
  npm(['exec', '--', 'tsc']);
  npm(['exec', '--', 'tsc', '--module', 'NodeNext', '--moduleResolution', 'NodeNext']);
  npm(['exec', '--', 'vite', 'build']);
  write(
    'styles.scss',
    `
@use 'pkg:@habsum/ui/styles';
@use 'pkg:@habsum/ui/styles/tokens';
@use 'pkg:@habsum/ui/styles/spacing';
.consumer { margin: spacing.spacing(2); }
`,
  );
  write(
    'smoke.mjs',
    `
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { compile, NodePackageImporter } from 'sass';
import { Button } from '@habsum/ui/components/Button';
import { Input } from '@habsum/ui/components/Input';
import { formatHumanDate } from '@habsum/ui/components/HumanDate';
import { BarGraph } from '@habsum/ui/components/graphs/BarGraph';
import { classBuilder } from '@habsum/ui/utils/class-builder';
import { ModalProvider } from '@habsum/ui/contexts/modal';
import { ToastProvider } from '@habsum/ui/contexts/toast';
for (const name of ${JSON.stringify(modules)}) assert(Object.keys(await import(name)).length > 0);
const html = renderToString(createElement(ModalProvider, null,
  createElement(ToastProvider, null,
    createElement(Button, { type: 'primary', text: 'External consumer', icon: 'check' }),
    createElement(Input, { 'aria-label': 'Name' }),
    createElement(BarGraph, { data: { test: { value: 2, top: 5, hoverLabel: 'Test' } } }))));
assert.match(html, /External consumer/);
assert.match(html, /bar-graph/);
assert.equal(formatHumanDate('2026-01-01', 480, '2026-01-01'), 'Today');
assert.throws(() => formatHumanDate('invalid', 0, '2026-01-01'), /Invalid date key/);
assert.match(readFileSync(new URL(import.meta.resolve('@habsum/ui/style.css')), 'utf8'), /\\.button/);
assert.match(compile('styles.scss', { importers: [new NodePackageImporter()] }).css, /margin: 8px/);
assert.equal(classBuilder({ active: true, inactive: false }, 'consumer'), 'consumer active');
await assert.rejects(import('@habsum/ui/utils/date-utils'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
console.log('All public exports, SSR, React hooks, CSS and Sass passed.');
`,
  );
  execFileSync(process.execPath, ['smoke.mjs'], { cwd: consumer, stdio: 'inherit' });
  npm(['ls', 'react', 'react-dom', '@habsum/ui']);
  console.log(
    `Verified @habsum/ui@${manifest.version}: ${paths.size} package files, ${modules.length} JavaScript entry points.`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
