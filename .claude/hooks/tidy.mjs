// After an edit, format the file and fix what ESLint can fix. What it cannot fix is reported back.
import { execFileSync } from 'node:child_process';

let input = '';
for await (const chunk of process.stdin) input += chunk;
const file = JSON.parse(input || '{}').tool_input?.file_path ?? '';
if (!/\.(ts|tsx|css|mjs|js)$/.test(file)) process.exit(0);

const run = (tool, ...args) =>
  execFileSync('npx', ['--no-install', tool, ...args, file], { encoding: 'utf8', stdio: 'pipe' });
try {
  if (!file.endsWith('.css')) run('eslint', '--fix');
} catch (e) {
  process.stderr.write(e.stdout || String(e.message));
  process.exitCode = 2;
}
try {
  run('prettier', '--write');
} catch (e) {
  process.stderr.write(e.stderr || String(e.message));
  process.exitCode = 2;
}
