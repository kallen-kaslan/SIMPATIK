import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { randomUUID } from 'node:crypto';
import { childEnv, sql, identity, cleanupFixtures } from '../db-runner.mjs';

Object.assign(process.env, childEnv('qa_app'));
const repo = await import('../../src/lib/repositori.ts');
const { db } = await import('../../src/lib/db.ts');
let ownerId;
const sessionIds = [];
const scoped = {
  cocokkan: async (input) => { const session = await repo.cocokkan(input, ownerId); sessionIds.push(session.id); return session; },
  bacaHasil: (id, offset, limit, belum) => repo.bacaHasil(id, offset, limit, belum, ownerId),
  daftarSesi: () => repo.daftarSesi(ownerId),
  konfirmasi: (input) => repo.konfirmasi(input, ownerId),
};

let masterId;
const masterBatch = randomUUID();
let sessionId;
const sessionBatch = randomUUID();
const fixture = [
  { deskripsi: 'QA-TIE', x: 107.6, y: -6.9 },
  { deskripsi: 'QA-TIE', x: 107.62, y: -6.9 },
  { deskripsi: 'QA-NEAR', x: 107.6005, y: -6.9 },
];

before(async () => {
  assert.equal(identity(), 'simpatik_qa|127.0.0.1|55432|D:/SIMPATIK-QA/simpatik-qa-01/data|3.7.0');
  const user = await db().pengguna.create({ data: { email: `qa-integration-${randomUUID()}@simpatik.test`, nama: 'QA Owner', sandi: 'synthetic-hash', role: 'USER' } });
  ownerId = user.id;
});
after(async () => {
  await cleanupFixtures(repo, db(), { ownerId, sessionIds, masterId });
  await db().$disconnect();
});

test('PostGIS geometry uses SRID 4326 and migration indexes exist', () => {
  const rows = sql("SELECT postgis_lib_version(), ST_SRID(ST_SetSRID(ST_MakePoint(107.6,-6.9),4326)), to_regclass('public.titik_master_geom_gist'), to_regclass('public.hasil_pencocokan_titik_master_id_idx');");
  assert.match(rows, /^3\.7\.0\|4326\|titik_master_geom_gist\|hasil_pencocokan_titik_master_id_idx$/);
});

test('master import is idempotent and matching persists synthetic results', async () => {
  const input = { nama: 'QA Master DB', kategori: 'TRAFO', file: 'qa-db-synthetic.csv', titik: fixture, batchId: masterBatch };
  const first = await repo.imporMaster(input);
  const retry = await repo.imporMaster(input);
  assert.ok(first.id);
  masterId = first.id;
  assert.equal(retry.id, first.id);
  assert.equal(retry.total, fixture.length);

  const session = await scoped.cocokkan({
    batchId: sessionBatch,
    nama: 'QA Sesi DB',
    masterIds: [masterId],
    toleransi: 15,
    titik: [
      { deskripsi: 'QA-TIE', x: 107.61, y: -6.9 },
      { deskripsi: 'QA-NEAR', x: 107.6005, y: -6.9 },
    ],
    final: true,
  });
  sessionId = session.id;
  assert.ok(sessionId);
  assert.equal(session.total, 2);
  const hasil = await scoped.bacaHasil(sessionId, 0, 10);
  assert.equal(hasil.length, 2);
  const titik = sql(`SELECT id FROM titik_master WHERE master_id = '${masterId}' AND deskripsi_a_bersih = 'QANEAR' ORDER BY id;`);
  assert.equal(hasil[1].masterId, titik);
  assert.equal(hasil[1].status, 'AKURAT');
  assert.equal(hasil[0].masterId, null);
  assert.equal(hasil[0].status, 'KANDIDAT_LOKASI_TERDEKAT');
  assert.equal(hasil[0].kandidatMaster.length, 2);
});

test('ambiguous result rejects bulk confirmation and accepts one valid manual candidate', async () => {
  const h = (await scoped.bacaHasil(sessionId, 0, 10))[0];
  assert.equal(h.masterId, null);
  assert.equal(h.kandidatMaster.length, 2);
  assert.throws(() => repo.rencanakanKonfirmasiBanyak([h], { sesiId: sessionId, ids: [h.id], keputusan: 'TERKONFIRMASI_VALID' }), /Pilih salah satu kandidat/);
  const updated = await scoped.konfirmasi({ id: h.id, sesiId: sessionId, keputusan: 'TERKONFIRMASI_VALID', kandidatId: h.kandidatMaster[0].id });
  assert.equal(updated.keputusan, 'TERKONFIRMASI_VALID');
  assert.equal(updated.masterId, h.kandidatMaster[0].id);
  assert.equal(updated.kandidatMaster.length, 2);
});

test('same database tie result remains stable across separate matching sessions', async () => {
  const first = (await scoped.bacaHasil(sessionId, 0, 10))[0];
  const secondSession = await scoped.cocokkan({ batchId: randomUUID(), nama: 'QA Tie Repeat', masterIds: [masterId], toleransi: 15, titik: [{ deskripsi: 'QA-TIE', x: 107.61, y: -6.9 }], final: true });
  const second = (await scoped.bacaHasil(secondSession.id, 0, 10))[0];
  assert.equal(second.masterId, null);
  assert.equal(second.keputusan, 'BELUM_DITINJAU');
  assert.deepEqual(second.kandidatMaster, first.kandidatMaster);
});

test('transaction rollback leaves no synthetic session after controlled failure', async () => {
  const rollbackId = '00000000-0000-4000-0000-000000000303';
  await assert.rejects(db().$transaction(async (tx) => {
    await tx.sesiPencocokan.create({ data: { id: rollbackId, nama: 'QA rollback', masterIds: [masterId] } });
    throw new Error('qa-controlled-rollback');
  }), /qa-controlled-rollback/);
  assert.equal((await db().sesiPencocokan.findUnique({ where: { id: rollbackId } })), null);
});

test('concurrent confirmation increments counter once', async () => {
  const h = (await scoped.bacaHasil(sessionId, 0, 10))[1];
  const before = (await scoped.daftarSesi()).find((s) => s.id === sessionId)?.dikonfirmasi ?? 0;
  await Promise.all([
    scoped.konfirmasi({ id: h.id, sesiId: sessionId, keputusan: 'TERKONFIRMASI_VALID' }),
    scoped.konfirmasi({ id: h.id, sesiId: sessionId, keputusan: 'TERKONFIRMASI_VALID' }),
  ]);
  const state = (await scoped.daftarSesi()).find((s) => s.id === sessionId);
  assert.equal(state?.dikonfirmasi, before + 1);
});

test('deleting synthetic master preserves result and nulls master reference', async () => {
  await repo.hapusMasterBanyak([masterId]);
  const deletedMasterId = masterId;
  masterId = undefined;
  const h = (await scoped.bacaHasil(sessionId, 0, 10))[0];
  assert.equal(h.masterId, null);
  assert.equal(sql(`SELECT count(*) FROM titik_master WHERE master_id = '${deletedMasterId}'`), '0');
});
