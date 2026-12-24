#!/usr/bin/env node
// Builds the single-file app (dist/index.html) from src/.
//   src/page.html   the page: notes, markup and controls, with @@STYLES@@ and @@SCRIPTS@@ where the CSS and JS go
//   src/styles.css  all styles
//   src/js/*.js     the script, in the order listed in src/js/ORDER. The files share one global scope (one <script>),
//                   so their order matters: a file may only use, at load time, what earlier files have declared.
// Each JS file is preceded by a "// @file js/NN-name.js" line, so tools/unbuild.mjs can split a built (or hand-edited)
// copy back into src/. --plain leaves those lines out (used once, to prove the split reproduced v38 byte for byte).
// Usage: node tools/build.mjs [--plain] [--out path]
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const plain = args.includes('--plain');
const oi = args.indexOf('--out');
const out = oi >= 0 ? args[oi + 1] : join(root, 'dist', 'index.html');

const rd = p => readFileSync(join(root, p), 'utf8');
const order = rd('src/js/ORDER')
  .split('\n')
  .map(s => s.trim())
  .filter(Boolean);
const js = order.map(f => (plain ? '' : `// @file js/${f}\n`) + rd(`src/js/${f}`)).join('\n');
const page = rd('src/page.html');
for (const m of ['@@STYLES@@', '@@SCRIPTS@@'])
  if (page.split('\n').filter(l => l === m).length !== 1)
    throw new Error(`src/page.html needs exactly one line "${m}"`);
const html = page
  .split('\n')
  .map(l => (l === '@@STYLES@@' ? rd('src/styles.css') : l === '@@SCRIPTS@@' ? js : l))
  .join('\n');

mkdirSync(dirname(out), {recursive: true});
writeFileSync(out, html);
console.log(`built ${out} (${(html.length / 1024).toFixed(0)} KB, ${order.length} script files)`);
