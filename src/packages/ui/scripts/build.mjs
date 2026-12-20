import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'sass';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const directory = fileURLToPath(new URL('../', import.meta.url));
const dist = new URL('../dist/', import.meta.url);

// Keep source imports extensionless while making both JS and declarations work in Node ESM.
function addRuntimeExtensions(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) {
      addRuntimeExtensions(file);
      continue;
    }
    if (!file.endsWith('.js') && !file.endsWith('.d.ts')) continue;

    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    let changed = false;
    const result = ts.transform(source, [
      (context) => {
        function visit(node) {
          if (ts.isStringLiteral(node) && /^\.{1,2}\//.test(node.text) && !extname(node.text)) {
            const parent = node.parent;
            const isModuleSpecifier =
              ((ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) &&
                parent.moduleSpecifier === node) ||
              (ts.isLiteralTypeNode(parent) &&
                ts.isImportTypeNode(parent.parent) &&
                parent.parent.argument === parent) ||
              (ts.isCallExpression(parent) &&
                parent.expression.kind === ts.SyntaxKind.ImportKeyword &&
                parent.arguments[0] === node);
            if (isModuleSpecifier) {
              const specifier = [`${node.text}.js`, `${node.text}/index.js`].find((candidate) =>
                existsSync(join(dirname(file), candidate)),
              );
              if (!specifier)
                throw new Error(`Cannot resolve emitted import ${node.text} in ${file}`);
              changed = true;
              return ts.factory.createStringLiteral(specifier, true);
            }
          }
          return ts.visitEachChild(node, visit, context);
        }
        return (node) => ts.visitNode(node, visit);
      },
    ]);
    try {
      if (changed) writeFileSync(file, ts.createPrinter().printFile(result.transformed[0]));
    } finally {
      result.dispose();
    }
  }
}

rmSync(dist, { recursive: true, force: true });
execFileSync(
  process.execPath,
  [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json'],
  {
    cwd: directory,
    stdio: 'inherit',
  },
);
addRuntimeExtensions(fileURLToPath(dist));
mkdirSync(dist, { recursive: true });
writeFileSync(new URL('style.css', dist), compile(`${directory}src/styles/index.scss`).css);
copyFileSync(new URL('../../../../LICENSE', import.meta.url), new URL('LICENSE', dist));
