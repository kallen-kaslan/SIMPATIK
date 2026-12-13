// Full JSON/PostGIS parity matrix. QA-only: disposable DB on 127.0.0.1:55432.
// F-QA-001 requires stable ambiguity and explicit candidate confirmation.
import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { childEnv, sql, identity, cleanupFixtures } from '../db-runner.mjs';

Object.assign(process.env, childEnv('qa_app'));
const { buatPencocok, buatSisaMaster, statusSetelahToleransi } = await import('../../src/lib/rumus-jarak.ts');
const repo = await import('../../src/lib/repositori.ts');
const { db } = await import('../../src/lib/db.ts');
let ownerId;
const sessionIds = [];
const cocokkan = async (input) => { const session = await repo.cocokkan(input, ownerId); sessionIds.push(session.id); return session; };
const bacaHasil = (id, offset, limit, belum) => repo.bacaHasil(id, offset, limit, belum, ownerId);
const ubahToleransiSesi = (id, toleransi) => repo.ubahToleransiSesi(id, toleransi, ownerId);
const konfirmasi = (input) => repo.konfirmasi(input, ownerId);

const RAD = Math.PI / 180;
const R = 6371008.8;
// Offset by meters using the same great-circle model as src/lib/rumus-jarak.ts.
function geser(x, y, meter, bearingDeg = 90) {
  const d = meter / R, b = bearingDeg * RAD, p1 = y * RAD;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  const l2 = x * RAD + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return { x: l2 / RAD, y: p2 / RAD };
}

const MASTER_BATCH = randomUUID();
const A = { x: 107.6, y: -6.9 };
const B = { x: 107.8, y: -6.9 };
const C = { x: 108.0, y: -6.9 };
const D = { x: 108.2, y: -6.9 };

// A2–A6 share A's master coordinate; each test moves only its B input.
const masterA1 = { ...A };
const masterA2 = { ...A };
const masterA3 = { ...A };
const masterA4 = { ...A };
const masterA5 = { ...A };
const masterA6 = { ...A };
const masterB1 = { ...B };
const masterC1 = { x: C.x - 0.01, y: C.y };
const masterC2 = { x: C.x + 0.01, y: C.y };
const masterD1 = { ...D };
const masterD2 = geser(D.x, D.y, 30);

// label -> fixture master point. Labels are the stable business identity used for comparison.
const titik = [
  ['A1', 'QA-A1', masterA1],
  ['A2', 'QA-A2', masterA2],
  ['A3', 'QA-A3', masterA3],
  ['A4', 'QA-A4', masterA4],
  ['A5', 'QA-A5', masterA5],
  ['A6', 'QA-A6', masterA6],
  ['B1', 'QA-B1', masterB1],
  ['C1', 'QA-C1', masterC1],
  ['C2', 'QA-C1', masterC2],
  ['D1', 'QA-D1', masterD1],
  ['D2', 'QA-D2', masterD2],
].map(([label, deskripsi, p]) => ({ id: label, masterId: 'm', deskripsi, bersih: deskripsi.replace(/[^A-Z0-9]/gi, '').toUpperCase(), x: p.x, y: p.y }));

const masters = [{ id: 'm', nama: 'QA Parity Full', kategori: 'QA', file: 'qa-parity-full.csv', total: titik.length, dibuat: '' }];
const jsonRow = (input, toleransi = 15, order = titik) => buatPencocok(order, masters, toleransi)(input, 'x', 's');

let masterId;
const rows = new Map(); // label -> {id, x, y, deskripsi}

function labelDariRow(row) {
  const hit = [...rows.entries()].find(([, r]) => String(r.id) === String(row.masterId));
  if (!hit) return null;
  return hit[0];
}
async function sesi(nama, titikMasuk, opts = {}) {
  return cocokkan({
    batchId: randomUUID(),
    nama,
    masterIds: [masterId],
    toleransi: opts.toleransi ?? 15,
    titik: titikMasuk,
    final: true,
    sertakanSisaMaster: opts.sertakanSisaMaster,
  });
}
async function banding(namaCase, input, opts = {}) {
  const sesiHasil = await sesi(namaCase, [input], opts);
  const [dbRow] = await bacaHasil(sesiHasil.id, 0, 10);
  const json = jsonRow(input, opts.toleransi ?? 15, opts.order ?? titik);
  return { sesiHasil, dbRow, json, labelDb: labelDariRow(dbRow) };
}

test.before(async () => {
  assert.equal(identity(), 'simpatik_qa|127.0.0.1|55432|D:/SIMPATIK-QA/simpatik-qa-01/data|3.7.0');
  const user = await db().pengguna.create({ data: { email: `qa-parity-full-${randomUUID()}@simpatik.test`, nama: 'QA Owner', sandi: 'synthetic-hash', role: 'USER' } });
  ownerId = user.id;
  const m = await repo.imporMaster({
    nama: 'QA Parity Full', kategori: 'QA', file: 'qa-parity-full.csv', batchId: MASTER_BATCH,
    titik: titik.map((t) => ({ deskripsi: t.deskripsi, x: t.x, y: t.y })),
  });
  masterId = m.id;
  for (const row of sql(`SELECT id, deskripsi_a_asli, koordinat_x, koordinat_y FROM titik_master WHERE master_id = '${masterId}';`).split('\n')) {
    const [id, deskripsi, x, y] = row.split('|');
    const label = titik.find((t) => t.deskripsi === deskripsi && Math.abs(t.x - Number(x)) < 1e-9 && Math.abs(t.y - Number(y)) < 1e-9)?.id;
    assert.ok(label, `unmatched master row ${row}`);
    rows.set(label, { id, deskripsi, x: Number(x), y: Number(y) });
  }
  assert.equal(rows.size, titik.length);
});

test.after(async () => {
  await cleanupFixtures(repo, db(), { ownerId, sessionIds, masterId });
  await db().$disconnect();
});

test('A1 exact code at 0 m agrees: AKURAT', async () => {
  const { dbRow, json, labelDb } = await banding('A1', { deskripsi: 'QA-A1', x: masterA1.x, y: masterA1.y });
  assert.equal(json.status, 'AKURAT');
  assert.equal(dbRow.status, 'AKURAT');
  assert.equal(labelDb, json.masterId);
  assert.ok(Math.abs(dbRow.jarak - json.jarak) < 0.01);
});

test('A2 exact code at 5 m agrees: AKURAT', async () => {
  const p = geser(A.x, A.y, 5);
  const { dbRow, json, labelDb } = await banding('A2', { deskripsi: 'QA-A2', x: p.x, y: p.y });
  assert.equal(json.status, 'AKURAT');
  assert.equal(dbRow.status, 'AKURAT');
  assert.equal(labelDb, json.masterId);
  assert.ok(Math.abs(dbRow.jarak - 5) < 0.05);
});

test('A3 exact code at 20 m agrees: PERLU_KOREKSI_JARAK', async () => {
  const p = geser(A.x, A.y, 20);
  const { dbRow, json, labelDb } = await banding('A3', { deskripsi: 'QA-A3', x: p.x, y: p.y });
  assert.equal(json.status, 'PERLU_KOREKSI_JARAK');
  assert.equal(dbRow.status, 'PERLU_KOREKSI_JARAK');
  assert.equal(labelDb, json.masterId);
});

test('A4 tolerance 14.9 m agrees: inside tolerance', async () => {
  const p = geser(A.x, A.y, 14.9);
  const { dbRow, json } = await banding('A4', { deskripsi: 'QA-A4', x: p.x, y: p.y });
  assert.equal(json.status, 'AKURAT');
  assert.equal(dbRow.status, 'AKURAT');
});

test('A5 tolerance 15.1 m agrees: outside tolerance', async () => {
  const p = geser(A.x, A.y, 15.1);
  const { dbRow, json } = await banding('A5', { deskripsi: 'QA-A5', x: p.x, y: p.y });
  assert.equal(json.status, 'PERLU_KOREKSI_JARAK');
  assert.equal(dbRow.status, 'PERLU_KOREKSI_JARAK');
});

test('A6 exact 15.0 m boundary is precision-sensitive, recorded not asserted equal', async () => {
  const p = geser(A.x, A.y, 15.0);
  const { dbRow, json } = await banding('A6', { deskripsi: 'QA-A6', x: p.x, y: p.y });
  // Both apply inclusive `<=`; only float rounding of two sphere models can differ here.
  for (const s of [json.status, dbRow.status]) assert.ok(['AKURAT', 'PERLU_KOREKSI_JARAK'].includes(s));
  console.log(`BOUNDARY-PRECISION tolerance15 json=${json.status} db=${dbRow.status} json_j=${json.jarak.toFixed(6)} db_j=${dbRow.jarak.toFixed(6)}`);
});

test('B1 no-code at 50 m agrees: KANDIDAT_LOKASI_TERDEKAT', async () => {
  const p = geser(B.x, B.y, 50);
  const { dbRow, json, labelDb } = await banding('B1-50', { deskripsi: '', x: p.x, y: p.y });
  assert.equal(json.status, 'KANDIDAT_LOKASI_TERDEKAT');
  assert.equal(dbRow.status, 'KANDIDAT_LOKASI_TERDEKAT');
  assert.equal(labelDb, 'B1');
});

test('B1 no-code at 99 m agrees: KANDIDAT_LOKASI_TERDEKAT', async () => {
  const p = geser(B.x, B.y, 99);
  const { dbRow, json } = await banding('B1-99', { deskripsi: '', x: p.x, y: p.y });
  assert.equal(json.status, 'KANDIDAT_LOKASI_TERDEKAT');
  assert.equal(dbRow.status, 'KANDIDAT_LOKASI_TERDEKAT');
});

test('B1 no-code at 100.5 m agrees: TIDAK_DITEMUKAN', async () => {
  const p = geser(B.x, B.y, 100.5);
  const { dbRow, json } = await banding('B1-100.5', { deskripsi: '', x: p.x, y: p.y });
  assert.equal(json.status, 'TIDAK_DITEMUKAN');
  assert.equal(dbRow.status, 'TIDAK_DITEMUKAN');
  assert.equal(dbRow.masterId, null);
});

test('B1 whitespace-only description behaves as no-code in both paths', async () => {
  const p = geser(B.x, B.y, 40);
  const { dbRow, json } = await banding('B1-ws', { deskripsi: '   ', x: p.x, y: p.y });
  assert.equal(json.status, 'KANDIDAT_LOKASI_TERDEKAT');
  assert.equal(dbRow.status, 'KANDIDAT_LOKASI_TERDEKAT');
});

test('C1/C2 equal-distance tie remains explicitly ambiguous in JSON and PostGIS', async () => {
  const input = { deskripsi: 'QA-C1', x: C.x, y: C.y };
  const normal = await banding('C1-forward', input);
  assert.equal(normal.json.masterId, null);
  assert.equal(normal.dbRow.masterId, null);
  assert.equal(normal.json.status, 'KANDIDAT_LOKASI_TERDEKAT');
  assert.equal(normal.dbRow.status, 'KANDIDAT_LOKASI_TERDEKAT');
  assert.deepEqual(normal.json.kandidatMaster?.map((candidate) => candidate.id).sort(), ['C1', 'C2']);
  assert.deepEqual(normal.dbRow.kandidatMaster?.map((candidate) => labelDariRow({ masterId: candidate.id })).sort(), ['C1', 'C2']);
  assert.ok(Math.abs(normal.json.jarak - normal.dbRow.jarak) < 0.05);

  const reversed = await banding('C1-reverse', input, { order: [...titik].reverse() });
  assert.equal(reversed.json.masterId, null);
  assert.equal(reversed.dbRow.masterId, null);
  assert.deepEqual(reversed.json.kandidatMaster?.map((candidate) => candidate.id).sort(), ['C1', 'C2']);
});

test('D audit remainder: HANYA_DI_MASTER covers exactly the unreferenced master points', async () => {
  const s = await sesi('D-audit', [{ deskripsi: 'QA-D1', x: masterD1.x, y: masterD1.y }], { sertakanSisaMaster: true });
  const hasil = await bacaHasil(s.id, 0, 50);
  const sisaDb = hasil.filter((h) => h.status === 'HANYA_DI_MASTER').map((h) => labelDariRow(h)).sort();
  const dipakaiDb = hasil.filter((h) => h.status !== 'HANYA_DI_MASTER').map((h) => labelDariRow(h)).filter(Boolean);
  const harapanSisa = titik.map((t) => t.id).filter((id) => !dipakaiDb.includes(id)).sort();

  // JSON path derives the remainder from the same referenced set.
  const hasilJson = [jsonRow({ deskripsi: 'QA-D1', x: masterD1.x, y: masterD1.y })]
    .map((h) => ({ ...h, sesiId: s.id }));
  const sisaJson = buatSisaMaster(titik, masters, hasilJson, s.id, 0).map((h) => h.masterId).sort();

  assert.deepEqual(sisaDb, harapanSisa);
  assert.deepEqual(sisaJson, harapanSisa);
  assert.ok(!sisaDb.includes('D1'), 'referenced master point must not appear as remainder');
  assert.ok(sisaDb.includes('D2'));
});

test('tolerance update flips status identically in JSON and PostGIS', async () => {
  const p = geser(A.x, A.y, 20);
  const s = await sesi('tol-update', [{ deskripsi: 'QA-A3', x: p.x, y: p.y }]);
  const before = (await bacaHasil(s.id, 0, 10))[0];
  assert.equal(before.status, 'PERLU_KOREKSI_JARAK');

  await ubahToleransiSesi(s.id, 30);
  const longgar = (await bacaHasil(s.id, 0, 10))[0];
  assert.equal(longgar.status, 'AKURAT');
  assert.equal(statusSetelahToleransi('PERLU_KOREKSI_JARAK', before.jarak, 30), 'AKURAT');

  await ubahToleransiSesi(s.id, 10);
  const ketat = (await bacaHasil(s.id, 0, 10))[0];
  assert.equal(ketat.status, 'PERLU_KOREKSI_JARAK');
  assert.equal(statusSetelahToleransi('AKURAT', before.jarak, 10), 'PERLU_KOREKSI_JARAK');
});

test('confirmation parity: terapkanKeputusan fields match persisted PostGIS row', async () => {
  const p = geser(A.x, A.y, 20);
  const s = await sesi('konfirmasi-parity', [{ deskripsi: 'QA-A3', x: p.x, y: p.y }]);
  const [row] = await bacaHasil(s.id, 0, 10);
  const tersimpan = await konfirmasi({ id: row.id, sesiId: s.id, keputusan: 'PAKAI_KOORDINAT_MASTER' });
  assert.equal(tersimpan.keputusan, 'PAKAI_KOORDINAT_MASTER');
  assert.equal(tersimpan.hasilX, row.ax);
  assert.equal(tersimpan.hasilY, row.ay);
  assert.equal(tersimpan.hasilDeskripsi, row.deskripsiB);
  const muatUlang = (await bacaHasil(s.id, 0, 10))[0];
  assert.equal(muatUlang.keputusan, tersimpan.keputusan);
  assert.equal(muatUlang.hasilX, tersimpan.hasilX);
  assert.equal(muatUlang.hasilY, tersimpan.hasilY);
});

// Classification, not parity: invalid/missing coordinates are rejected by
// petakanBaris/koordinat before either storage path runs, so no repo-level
// comparison exists. Running this here proves the boundary still holds.
const { koordinat, petakanBaris } = await import('../../src/lib/bersihkan-data.ts');

test('invalid and missing coordinates are rejected upstream, never reach either path', () => {
  for (const [x, y] of [[NaN, -6.9], [107.6, 91], [200, -6.9], ['', ''], [null, null]]) {
    assert.throws(() => koordinat(x, y), /Koordinat tidak valid/);
  }
  const { titik: ok, errors } = petakanBaris(
    [{ d: 'QA-OK', x: '107.6', y: '-6.9' }],
    { deskripsi: 'd', x: 'x', y: 'y' },
    false,
  );
  assert.equal(errors.length, 0);
  assert.equal(ok.length, 1);
});

test('missing description on a master row is rejected before import', async () => {
  const m = await repo.daftarMaster().then((r) => r[0]);
  assert.ok(m);
  await assert.rejects(
    repo.imporMaster({ nama: 'QA kosong', kategori: 'QA', file: 'x.csv', batchId: randomUUID(), titik: [{ deskripsi: '   ', x: A.x, y: A.y }] }),
    /deskripsi/,
  );
});
