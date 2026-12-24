#!/usr/bin/env node
// Checks the code with ESLint (rules in eslint.config.mjs). The script files share one global scope, so they are checked joined
// together, as build.mjs joins them: a name that no file declares, or that none uses, is found wherever it is. In the tests,
// functions handed to the page may use the script's own names. Problems are listed by file and line; the exit code is 1 if
// there are any. Usage: node tools/lint.mjs
import {readFileSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ESLint} from 'eslint';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const order = readFileSync(join(root, 'src/js/ORDER'), 'utf8').split('\n').filter(Boolean);
const starts = [];
let joined = '',
  line = 1;
for (const f of order) {
  const text = readFileSync(join(root, 'src/js', f), 'utf8');
  starts.push({file: `src/js/${f}`, line});
  joined += text + '\n';
  line += text.split('\n').length;
}
// The names the script declares at its top level: `const a`, `function b`, and the later names of a list `const a = 1,\n  b = 2`
const {parse} = await import('espree');
const names = new Set();
const add = p => {
  if (!p) return;
  if (p.type === 'Identifier') names.add(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach(q => add(q.value || q.argument));
  else if (p.type === 'ArrayPattern') p.elements.forEach(add);
  else if (p.type === 'AssignmentPattern') add(p.left);
};
for (const n of parse(joined, {ecmaVersion: 2024}).body) {
  if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') add(n.id);
  if (n.type === 'VariableDeclaration') n.declarations.forEach(d => add(d.id));
}

const problems = [];
const script = await new ESLint({cwd: root}).lintText(joined, {filePath: join(root, 'src/js/joined.js')});
for (const m of script[0].messages) {
  const s = starts.findLast(s => s.line <= m.line);
  problems.push(`${s.file}:${m.line - s.line + 1}:${m.column}  ${m.message}  ${m.ruleId || ''}`);
}
const page = Object.fromEntries([...names].map(n => [n, 'writable']));
const own = {};
for (const f of ['tests/run.mjs', 'tests/ui.mjs', 'tests/tactics.mjs'])
  for (const m of readFileSync(join(root, f), 'utf8').matchAll(/window\.(\w+) = /g)) own[m[1]] = 'writable'; // helpers a test puts in the page
const rest = new ESLint({
  cwd: root,
  overrideConfig: [
    {
      files: ['tests/**/*.mjs'],
      languageOptions: {globals: {...page, ...own}},
      rules: {'no-redeclare': ['error', {builtinGlobals: false}]}
    }
  ]
});
for (const r of await rest.lintFiles(['tests/**/*.mjs', 'tools/**/*.mjs', '*.mjs']))
  for (const m of r.messages)
    problems.push(`${relative(root, r.filePath)}:${m.line}:${m.column}  ${m.message}  ${m.ruleId || ''}`);
console.log(problems.length ? problems.join('\n') + `\n${problems.length} problems` : 'lint: no problems');
process.exit(problems.length ? 1 : 0);
