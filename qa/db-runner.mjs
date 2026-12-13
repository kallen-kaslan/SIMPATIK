import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verifyOwnedDirectory } from './assert-db-env.mjs';
import { qaExecution } from './isolation.mjs';

export const project = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
export const base = 'D:/SIMPATIK-QA/simpatik-qa-01';
export const appDir = path.join(base, 'application');
export const bin = 'C:/Program Files/PostgreSQL/18/bin';
export const resultDir = path.join(base, 'results');
export const qaConfig = path.join(base, 'config', 'migration.env');
export const qaTarget = '127.0.0.1:55432/simpatik_qa';
export function childEnv(role = 'qa_app') {
  const secret = fs.readFileSync(path.join(base, 'secrets', role === 'qa_admin' ? 'admin.pw' : 'app.pw'), 'utf8').trim();
  assert.ok(secret.length >= 32);
  const url = `postgresql://${role}:${encodeURIComponent(secret)}@127.0.0.1:55432/simpatik_qa?schema=public&connection_limit=4`;
  const env = {};
  for (const key of ['SystemRoot', 'WINDIR', 'COMSPEC', 'TEMP', 'TMP', 'PATH', 'PATHEXT', 'LOCALAPPDATA', 'USERPROFILE']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  Object.assign(env, {
    QA_SANDBOX: '1', QA_RUN_ID: 'simpatik-qa-01', QA_DATA_DIR: path.join(base, 'data'),
    QA_DATABASE_NAME: 'simpatik_qa', QA_DATABASE_PORT: '55432', DATABASE_URL: url,
    PGHOST: '127.0.0.1', PGPORT: '55432', PGDATABASE: 'simpatik_qa', PGUSER: role,
    PGPASSWORD: secret, PGCONNECT_TIMEOUT: '5',
    SESSION_SECRET: 'qa-only-synthetic-session-material-not-production-2026',
    NODE_ENV: 'development', NEXT_TELEMETRY_DISABLED: '1', CHECKPOINT_DISABLE: '1',
  });
  verifyOwnedDirectory(path.join(base, 'data'), env);
  return env;
}
export async function cleanupFixtures(repo, db, { ownerId, sessionIds, masterId }) {
  identity();
  if (sessionIds.length) await repo.hapusSesiBanyak(sessionIds, ownerId);
  if (masterId) await repo.hapusMaster(masterId);
  if (ownerId) await db.pengguna.delete({ where: { id: ownerId } });
}
export function sql(text, role = 'qa_admin') {
  const r = spawnSync(path.join(bin, 'psql.exe'), ['-X', '-w', '-v', 'ON_ERROR_STOP=1', '-A', '-t', '-F', '|'], {
    env: childEnv(role), cwd: base, input: text, encoding: 'utf8', timeout: 20000,
  });
  if (r.status !== 0) throw new Error(`QA SQL failed (exit ${r.status}): ${(r.stderr ?? '').replace(/postgresql:\/\/\S+/g, '[REDACTED_URL]').slice(0, 1200)}`);
  return r.stdout.trim();
}
export function identity() {
  const row = sql("SELECT current_database(), inet_server_addr(), inet_server_port(), current_setting('data_directory'), postgis_lib_version();");
  assert.equal(row.replaceAll('\\', '/').toLowerCase(), 'simpatik_qa|127.0.0.1|55432|d:/simpatik-qa/simpatik-qa-01/data|3.7.0');
  return row;
}
export function snapshot() {
  if (fs.existsSync(appDir)) {
    assert.ok(!fs.readdirSync(appDir).some(n => n.startsWith('.env')), 'Existing QA mirror contains environment file');
  } else {
    fs.mkdirSync(appDir);
  }
  for (const name of ['src', 'prisma', 'scripts']) fs.cpSync(path.join(project, name), path.join(appDir, name), { recursive: true, dereference: false, filter: (p) => { assert.ok(!fs.lstatSync(p).isSymbolicLink()); return true; } });
  for (const name of ['package.json', 'package-lock.json', 'tsconfig.json', 'next.config.ts', 'postcss.config.mjs']) fs.copyFileSync(path.join(project, name), path.join(appDir, name));
  fs.mkdirSync(path.dirname(qaConfig), { recursive: true });
  if (!fs.existsSync(qaConfig)) fs.writeFileSync(qaConfig, `DATABASE_URL=${childEnv('qa_admin').DATABASE_URL}\nSESSION_SECRET=qa-only-synthetic-session-material-not-production-2026\n`, { encoding: 'utf8', flag: 'wx' });
  fs.mkdirSync(path.join(appDir, 'public'), { recursive: true });
  fs.copyFileSync(path.join(project, 'public/pekerja-excel.js'), path.join(appDir, 'public/pekerja-excel.js'));
  fs.cpSync(path.join(project, 'public/vendor'), path.join(appDir, 'public/vendor'), { recursive: true });
  if (!fs.existsSync(path.join(appDir, 'node_modules'))) fs.symlinkSync(path.join(project, 'node_modules'), path.join(appDir, 'node_modules'), 'junction');
  fs.mkdirSync(resultDir, { recursive: true });
  assert.ok(!fs.readdirSync(appDir).some(n => n.startsWith('.env')));
}
function migrate() {
  identity();
  sql('ALTER DATABASE simpatik_qa OWNER TO qa_admin; REVOKE CREATE ON SCHEMA public FROM PUBLIC;');
  const plan = qaExecution(appDir, qaConfig, childEnv('qa_admin'));
  assert.equal(plan.databaseUrl, plan.env.DATABASE_URL);
  const r = spawnSync(process.execPath, plan.args, {
    env: plan.env, cwd: plan.cwd, encoding: 'utf8', timeout: 120000,
  });
  const safe = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.replace(/postgresql:\/\/[^\s"']+/g, '[REDACTED_QA_URL]');
  fs.writeFileSync(path.join(resultDir, 'migration.log'), safe);
  console.log(safe);
  assert.equal(r.status, 0, 'QA migration failed');
  sql(`REVOKE ALL ON DATABASE simpatik_qa FROM PUBLIC;
GRANT CONNECT ON DATABASE simpatik_qa TO qa_app;
GRANT USAGE ON SCHEMA public TO qa_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO qa_app;
REVOKE ALL ON TABLE _prisma_migrations FROM qa_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO qa_app;
ALTER ROLE qa_app SET statement_timeout='15s';
ALTER ROLE qa_app SET lock_timeout='5s';`);
  console.log('MIGRATION_AND_RUNTIME_GRANTS_VERIFIED', identity());
}
const main = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (main) {
  const mode = process.argv[2];
  if (mode === 'snapshot') { snapshot(); console.log('QA_SNAPSHOT_CREATED_WITHOUT_ENV_OR_OPERATIONAL_FIXTURES'); }
  else if (mode === 'migrate') migrate();
  else if (mode === 'identity') console.log(identity());
  else throw new Error('Choose snapshot, identity or migrate');
}
