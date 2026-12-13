import assert from 'node:assert/strict';
import { childEnv, identity } from './db-runner.mjs';
const ids = process.argv.slice(2);
assert.equal(ids.length, 4);
for (const id of ids) assert.ok(!id || /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id), 'Invalid fixture ID');
const [sessionId, masterId, aId, cId] = ids;
assert.ok(!sessionId || aId, 'Missing fixture owner');
identity();
Object.assign(process.env, childEnv('qa_app'));
const repo = await import('../src/lib/repositori.ts');
const { db } = await import('../src/lib/db.ts');
try {
  if (sessionId) await repo.hapusSesiBanyak([sessionId], aId);
  if (masterId) await repo.hapusMaster(masterId);
  for (const id of [aId, cId]) if (id) await db().pengguna.delete({ where: { id } });
} finally { await db().$disconnect(); }
console.log('QA_MULTI_USER_FIXTURES_CLEANED');
