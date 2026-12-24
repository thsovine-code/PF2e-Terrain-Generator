#!/usr/bin/env node
// Splits a built single-file app back into src/ (the reverse of build.mjs), so a copy edited by hand (on the PC, or in
// the artifact) can come back into the repo. The page must have one <style> block and one <script> block, each opening
// and closing on lines of their own, and the script must still carry its "// @file js/NN-name.js" lines.
// Files named in the page replace those in src/js; ORDER is rewritten to match. Files in src/js the page no longer names
// are listed, not deleted.
// Usage: node tools/unbuild.mjs path/to/index.html [--check]   (--check: only report what would change)
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [src, ...rest] = process.argv.slice(2);
if (!src) {
  console.error('usage: node tools/unbuild.mjs <built.html> [--check]');
  process.exit(2);
}
const check = rest.includes('--check');
const L = readFileSync(src, 'utf8').split('\n');

const one = (pred, what) => {
  const ix = L.map((l, i) => (pred(l) ? i : -1)).filter(i => i >= 0);
  if (ix.length !== 1) throw new Error(`expected exactly one ${what} line, found ${ix.length}`);
  return ix[0];
};
const s0 = one(l => l === '<style>', '"<style>"'),
  s1 = one(l => l.startsWith('</style>'), '"</style>…"');
const j0 = one(l => l === '<script>', '"<script>"'),
  j1 = one(l => l.startsWith('</script>'), '"</script>…"');
if (!(s0 < s1 && s1 < j0 && j0 < j1)) throw new Error('style and script blocks are not in the expected order');

const page = [...L.slice(0, s0 + 1), '@@STYLES@@', ...L.slice(s1, j0 + 1), '@@SCRIPTS@@', ...L.slice(j1)].join('\n');
const css = L.slice(s0 + 1, s1).join('\n');
const body = L.slice(j0 + 1, j1),
  files = [];
for (const l of body) {
  const m = /^\/\/ @file js\/([\w.-]+\.js)$/.exec(l);
  if (m) files.push({name: m[1], lines: []});
  else if (!files.length)
    throw new Error('script does not start with a "// @file js/…" line; was it built with --plain?');
  else files.at(-1).lines.push(l);
}

const changes = [];
const put = (rel, text) => {
  const p = join(root, rel),
    old = existsSync(p) ? readFileSync(p, 'utf8') : null;
  if (old === text) return;
  changes.push(old === null ? `new      ${rel}` : `changed  ${rel}`);
  if (!check) writeFileSync(p, text);
};
put('src/page.html', page);
put('src/styles.css', css);
for (const f of files) put(`src/js/${f.name}`, f.lines.join('\n'));
put('src/js/ORDER', files.map(f => f.name).join('\n') + '\n');
const named = new Set(files.map(f => f.name));
for (const f of readdirSync(join(root, 'src/js')))
  if (f.endsWith('.js') && !named.has(f))
    changes.push(`unused   src/js/${f} (no longer in the page; delete it if that is intended)`);
console.log(changes.length ? changes.join('\n') : 'no changes');
