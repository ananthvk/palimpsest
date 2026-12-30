import js from '@eslint/js';
import ts from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

/** Anything that gives different answers in different browsers would make replays drift apart. */
const drift = [
  'random',
  'sin',
  'cos',
  'tan',
  'exp',
  'pow',
  'log',
  'log2',
  'log10',
  'hypot',
  'atan',
  'atan2',
  'cbrt',
];

/** Who may know about whom. The simulation knows nobody, the game knows the simulation, and only the page knows it all.
 *  That way the simulation can be tested, or run on a server, without a browser anywhere near it. */
const keepOut = (...folders) => ({
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          regex: `^(\\.\\./)+(${folders.join('|')})(/|$)|^react`,
          message: `This layer must not know about ${folders.join(', ')}.`,
        },
      ],
    },
  ],
});
const browser = [
  'window',
  'document',
  'localStorage',
  'navigator',
  'fetch',
  'postMessage',
  'requestAnimationFrame',
];

export default ts.config(
  { ignores: ['dist', 'node_modules', '.claude/worktrees', 'src/sim/minds.ts'] },
  js.configs.recommended,
  ts.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node, ...globals.worker } },
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      // One thing per line, so a reader and a diff can both follow.
      'one-var': ['error', 'never'],
      curly: ['error', 'multi-line'],
      'prefer-const': ['error', { destructuring: 'all' }],
      'no-var': 'error',
      eqeqeq: ['error', 'smart'],
      'no-empty': ['error', { allowEmptyCatch: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
    },
  },
  {
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        ...drift.map(property => ({
          object: 'Math',
          property,
          message: 'Differs between browsers. Use dmath.ts or rng.ts.',
        })),
      ],
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: 'The simulation knows only w.year.' },
        'performance',
        ...browser,
      ],
      ...keepOut('game', 'render', 'ui', 'protocol', 'gate', 'shelf', 'main'),
    },
  },
  {
    files: ['src/game/**/*.ts'],
    rules: keepOut('render', 'ui', 'main'),
  },
);
