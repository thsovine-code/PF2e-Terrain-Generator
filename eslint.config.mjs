// The files in src/js are not modules: they are joined into one <script> and share its global scope. So they are checked as
// they run, all together, by tools/lint.mjs, which joins them and reports each problem at its own file and line.
import globals from 'globals';

const rules = {
  'no-undef': 'error',
  'no-unused-vars': [
    'error',
    {
      vars: 'all',
      args: 'none',
      caughtErrors: 'none',
      varsIgnorePattern: '^_',
      destructuredArrayIgnorePattern: '^_',
      ignoreRestSiblings: true
    }
  ],
  'no-redeclare': ['error', {builtinGlobals: false}],
  'no-dupe-keys': 'error',
  'no-dupe-args': 'error',
  'no-dupe-else-if': 'error',
  'no-duplicate-case': 'error',
  'no-unreachable': 'error',
  'no-fallthrough': 'error',
  'no-constant-binary-expression': 'error',
  'no-self-assign': 'error',
  'no-self-compare': 'error',
  'no-func-assign': 'error',
  'no-const-assign': 'error',
  'no-import-assign': 'error',
  'no-sparse-arrays': 'error',
  'no-shadow-restricted-names': 'error',
  'no-unsafe-finally': 'error',
  'no-unsafe-negation': 'error',
  'no-loss-of-precision': 'error',
  'no-compare-neg-zero': 'error',
  'no-cond-assign': ['error', 'except-parens'],
  'use-isnan': 'error',
  'valid-typeof': 'error',
  'getter-return': 'error',
  'no-var': 'error'
};

export default [
  {ignores: ['dist/', 'tests/out/', 'tests/scratch/', 'node_modules/']},
  {
    files: ['src/js/**/*.js'],
    languageOptions: {ecmaVersion: 2024, sourceType: 'script', globals: {...globals.browser, ...globals.worker}},
    rules
  },
  // The tests hand functions to the page, so they use its names as well as Node's
  {
    files: ['tests/**/*.mjs', 'tools/**/*.mjs', '*.mjs'],
    languageOptions: {ecmaVersion: 2024, sourceType: 'module', globals: {...globals.node, ...globals.browser}},
    rules
  }
];
