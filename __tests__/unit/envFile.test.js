import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dir, '..', '..');
const toEnvFile = join(root, 'scripts/hosting/to-env-file.mjs');
const loadEnv = join(root, 'scripts/hosting/load-env.sh');

// Values a real env has: a PEM with newlines, URLs with & and ?, and characters
// the shell would otherwise expand or split on.
const values = {
  PISTON_CA_CERT: '-----BEGIN CERTIFICATE-----\nMIIB\nabc==\n-----END CERTIFICATE-----',
  MONGO_URI: 'mongodb+srv://u:p%40ss@host/db?retryWrites=true&w=majority',
  TRICKY: `it's "quoted" $HOME \`date\` \\ end`,
  EMPTY: '',
};

function writeEnvFile(obj) {
  const out = spawnSync('node', [toEnvFile], { input: JSON.stringify(obj), encoding: 'utf8' });
  expect(out.status).toBe(0);
  const dir = mkdtempSync(join(tmpdir(), 'envfile-'));
  const file = join(dir, 'env');
  writeFileSync(file, out.stdout);
  return file;
}

function envAfterLoading(file) {
  const out = spawnSync(
    'sh',
    ['-c', `. "${loadEnv}"; node -e 'process.stdout.write(JSON.stringify(process.env))'`],
    { env: { PATH: process.env.PATH, ADORIO_ENV_FILE: file }, encoding: 'utf8' },
  );
  expect(out.status).toBe(0);
  return JSON.parse(out.stdout);
}

describe('env file for hosts that mount secrets as a file', () => {
  test('every value comes back exactly as it went in', () => {
    const env = envAfterLoading(writeEnvFile(values));
    for (const [key, value] of Object.entries(values)) expect(env[key]).toBe(value);
  });

  test('a missing file changes nothing, so hosts that set env vars directly still work', () => {
    const env = envAfterLoading('/nonexistent/env');
    expect(env.MONGO_URI).toBeUndefined();
  });

  test('rejects key names the shell could not assign', () => {
    const out = spawnSync('node', [toEnvFile], {
      input: JSON.stringify({ 'BAD-KEY': 'x' }),
      encoding: 'utf8',
    });
    expect(out.status).not.toBe(0);
  });
});
