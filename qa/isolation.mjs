import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';

const TARGET = '127.0.0.1:55432/simpatik_qa';
const ALLOWED = new Set(['DATABASE_URL', 'SESSION_SECRET']);
const INHERITED = ['PATH', 'SystemRoot', 'WINDIR', 'COMSPEC', 'TEMP', 'TMP', 'PATHEXT', 'LOCALAPPDATA', 'USERPROFILE'];

function reject(message) { throw new Error(message); }
function assertRuntime(root) {
  if (!fs.existsSync(path.join(root, 'scripts/deployment-runtime.ts'))) reject('RUNTIME_WRAPPER_MISSING');
  if (!fs.existsSync(path.join(root, 'prisma/schema.prisma'))) reject('RUNTIME_SCHEMA_MISSING');
  if (fs.readdirSync(root).some((n) => /^\.env(?:\.|$)/i.test(n) || /^prisma\.config\./i.test(n))) reject('FORBIDDEN_ENVIRONMENT');
  const prisma = path.join(root, 'prisma');
  if (fs.readdirSync(prisma).some((n) => /^\.env(?:\.|$)/i.test(n) || /^prisma\.config\./i.test(n)) || fs.existsSync(path.join(root, 'prisma.config.ts')) || fs.existsSync(path.join(root, '.config/prisma.ts'))) reject('FORBIDDEN_ENVIRONMENT');
  const schema = fs.readFileSync(path.join(root, 'prisma/schema.prisma'), 'utf8');
  if (/directUrl\s*=|shadowDatabaseUrl\s*=/.test(schema)) reject('DATASOURCE_OVERRIDE');
}
export function qaExecution(root, configPath, inherited = process.env) {
  assertRuntime(root);
  if (!fs.existsSync(configPath)) reject('CONFIG_NOT_FOUND');
  const values = parseEnv(fs.readFileSync(configPath, 'utf8'));
  for (const key of Object.keys(values)) if (!ALLOWED.has(key)) reject(`CONFIG_KEY_${key}`);
  const databaseUrl = values.DATABASE_URL;
  let url;
  try { url = new URL(databaseUrl); } catch { reject('TARGET_MISMATCH'); }
  if (url.protocol !== 'postgresql:' || `${url.hostname}:${url.port}${url.pathname}` !== TARGET || url.searchParams.get('schema') !== 'public' || [...url.searchParams.keys()].some((key) => !['schema', 'connection_limit'].includes(key))) reject('TARGET_MISMATCH');
  const env = Object.create(null);
  for (const key of INHERITED) if (inherited[key]) env[key] = inherited[key];
  env.QA_SANDBOX = '1';
  env.NODE_ENV = 'production';
  env.DATABASE_URL = url.href;
  env.SESSION_SECRET = values.SESSION_SECRET ?? 'qa-only-synthetic-session-material-not-production-2026';
  return {
    cwd: root,
    databaseUrl: url.href,
    env,
    args: ['--import', 'tsx', path.join(root, 'scripts/deployment-runtime.ts'), 'migrate', configPath, TARGET, '--confirm-approval'],
  };
}
