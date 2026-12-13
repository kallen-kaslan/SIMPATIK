import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const project = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const qaRoot = 'D:/SIMPATIK-QA/simpatik-qa-01';
const runtime = path.join(project, 'qa-artifacts', `final-e2e-runtime-${process.pid}`);
fs.mkdirSync(runtime, { recursive: true });
for (const name of ['src', 'public']) fs.cpSync(path.join(project, name), path.join(runtime, name), { recursive: true });
for (const name of ['package.json', 'next.config.ts', 'postcss.config.mjs', 'tsconfig.json']) fs.copyFileSync(path.join(project, name), path.join(runtime, name));
if (!fs.existsSync(path.join(runtime, 'node_modules'))) fs.symlinkSync(path.join(project, 'node_modules'), path.join(runtime, 'node_modules'), 'junction');
const password = fs.readFileSync(path.join(qaRoot, 'secrets/admin.pw'), 'utf8').trim();
const salt = '0'.repeat(32);
const hash = (await import('node:crypto')).scryptSync('qa-synthetic-password', salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }).toString('hex');
const env = {};
for (const key of ['SystemRoot', 'WINDIR', 'COMSPEC', 'TEMP', 'TMP', 'PATH', 'PATHEXT', 'LOCALAPPDATA', 'USERPROFILE']) if (process.env[key]) env[key] = process.env[key];
Object.assign(env, {
  QA_SANDBOX: '1', QA_RUN_ID: 'simpatik-final-e2e-20261212', QA_DATA_DIR: path.join(qaRoot, 'data'),
  QA_DATABASE_NAME: 'simpatik_e2e_final_20261212', QA_DATABASE_PORT: '55432',
  DATABASE_URL: `postgresql://qa_admin:${encodeURIComponent(password)}@127.0.0.1:55432/simpatik_e2e_final_20261212?schema=public&connection_limit=8`,
  ADMIN_EMAIL: 'qa-admin@simpatik.test', ADMIN_PASSWORD_HASH: `scrypt:32768:8:3:${salt}:${hash}`,
  NODE_ENV: 'development', PORT: '3003', SESSION_SECRET: 'qa-final-e2e-session-secret-2026',
  NEXT_TELEMETRY_DISABLED: '1', NEXT_PUBLIC_MAP_TILE_URL: '', NEXT_PUBLIC_MAP_TILE_ATTRIBUTION: '',
  NEXT_PUBLIC_MAP_SATELLITE_TILE_URL: '', NEXT_PUBLIC_MAP_SATELLITE_TILE_ATTRIBUTION: '',
});
const next = path.join(project, 'node_modules/next/dist/bin/next');
fs.cpSync(path.join(project, '.next'), path.join(runtime, '.next'), { recursive: true });
const child = spawn(process.execPath, [next, 'start', '--hostname', '127.0.0.1', '--port', '3003'], { cwd: runtime, env: { ...env, NODE_ENV: 'production' }, stdio: 'inherit', windowsHide: true });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
