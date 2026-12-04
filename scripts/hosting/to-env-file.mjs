#!/usr/bin/env node
// Turns a JSON object of env vars (stdin) into a file that load-env.sh can
// source. Every value is single-quoted, so newlines (PEM certs), $, quotes and
// spaces survive as they are.
import { readFileSync } from 'node:fs';

const vars = JSON.parse(readFileSync(0, 'utf8'));
const lines = [];
for (const [key, value] of Object.entries(vars)) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
    console.error(`not a valid env var name: ${key}`);
    process.exit(1);
  }
  lines.push(`${key}='${String(value).replaceAll("'", "'\\''")}'`);
}
process.stdout.write(lines.join('\n') + '\n');
