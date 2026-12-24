#!/usr/bin/env node
// Runs every check: format, lint, build, the interface and save tests, the scene tests (in as many parts at once as the computer
// has processors, up to four) and how the maps play. Stops after the first step that fails, showing what it said.
// Usage: node tools/test.mjs [--fast]   (--fast: leave out the scene tests and how the maps play)
import {spawn} from 'node:child_process';
import {availableParallelism} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'),
  fast = process.argv.includes('--fast'),
  parts = Math.max(1, Math.min(4, availableParallelism()));
const run = args =>
  new Promise(done => {
    let out = '';
    const p = spawn(process.execPath, args, {cwd: root});
    p.stdout.on('data', d => (out += d));
    p.stderr.on('data', d => (out += d));
    p.on('close', code => done({args, code, out}));
  });
const STEPS = [
  ['format', [['node_modules/prettier/bin/prettier.cjs', '--check', '--log-level', 'warn', '.']]],
  ['lint', [['tools/lint.mjs']]],
  ['build', [['tools/build.mjs']]],
  ['interface', [['tests/ui.mjs']]],
  ['saves', [['tests/saves.mjs']]],
  ...(fast
    ? []
    : [
        ['scenes', Array.from({length: parts}, (_, k) => ['tests/run.mjs', '--part', `${k + 1}/${parts}`])],
        ['how the maps play', [['tests/tactics.mjs']]]
      ])
];
for (const [name, jobs] of STEPS) {
  const t = Date.now(),
    res = await Promise.all(jobs.map(run)),
    bad = res.filter(r => r.code);
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name} (${Math.round((Date.now() - t) / 1000)} s)`);
  if (!bad.length) continue;
  for (const r of bad) console.log(`\n$ node ${r.args.join(' ')}\n${r.out.trim()}`);
  process.exit(1);
}
console.log('all passing');
