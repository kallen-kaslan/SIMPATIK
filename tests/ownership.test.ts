import assert from "node:assert/strict";
import { mkdtemp, writeFile, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";

test("JSON repository isolates sessions, batch replay, results and writes for each owner", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "simpatik-ownership-"));
  const repo = path.resolve("src/lib/repositori.ts").replaceAll("\\", "/");
  try {
    await mkdir(path.join(dir, "data"));
    await writeFile(path.join(dir, "data/simpatik.json"), JSON.stringify({
      masters: [{ id: "master", nama: "Shared", kategori: "TRAFO", file: "synthetic", total: 1, dibuat: "2026-12-10" }],
      titik: [{ id: "1", masterId: "master", deskripsi: "QA", bersih: "QA", x: 0, y: 0 }],
      sesi: [{ id: "legacy", nama: "Legacy", total: 0, masterIds: ["master"] }], hasil: [], batches: [],
    }));
    const r = spawnSync(process.execPath, ["--import", pathToFileURL(path.resolve("node_modules/tsx/dist/loader.mjs")).href, "--input-type=module", "-e", `
      import assert from 'node:assert/strict';
      import * as r from ${JSON.stringify("file:///" + repo)};
      assert.deepEqual(await r.daftarSesi('a'), []);
      const input = { batchId:'batch-a', nama:'A', masterIds:['master'], toleransi:15, titik:[{deskripsi:'QA',x:0,y:0}] };
      const a = await r.cocokkan(input, 'a');
      assert.equal(a.pemilikId, 'a');
      assert.equal((await r.daftarSesi('a')).length, 1);
      assert.deepEqual(await r.daftarSesi('c'), []);
      assert.deepEqual(await r.daftarSesi('admin'), []);
      const c = await r.cocokkan({...input,batchId:'batch-c',nama:'C'}, 'c');
      assert.notEqual(c.id,a.id);
      const [h] = await r.bacaHasil(a.id,0,10,false,'a');
      assert.equal(h.deskripsiA,'QA');
      const denied = async (label, action) => { try { await action; assert.fail(label); } catch (e) { if (e?.code === 'ERR_ASSERTION') throw e; assert.equal(e.status, 404, label); } };
      await denied('read other', r.bacaHasil(a.id,0,10,false,'c'));
      await denied('read legacy', r.bacaHasil('legacy',0,10,false,'a'));
      await denied('replay other', r.cocokkan(input,'c'));
      await denied('continue other', r.cocokkan({...input,batchId:'new',sesiId:a.id},'c'));
      await denied('rename other', r.ubahSesi(a.id,'wrong','c'));
      await denied('tolerance other', r.ubahToleransiSesi(a.id,20,'c'));
      await denied('confirm other', r.konfirmasi({id:h.id,sesiId:a.id,keputusan:'TERKONFIRMASI_VALID'},'c'));
      await denied('bulk other', r.konfirmasiBanyak({ids:[h.id],sesiId:a.id,keputusan:'TERKONFIRMASI_VALID'},'c'));
      await denied('note other', r.ubahCatatanManual({id:h.id,sesiId:a.id,catatanManual:'wrong'},'c'));
      await denied('map other', r.titikPeta({minX:-1,maxX:1,minY:-1,maxY:1},a.id,undefined,false,'c'));
      await r.ubahCatatanManual({id:h.id,sesiId:a.id,catatanManual:'A only'},'a');
      assert.equal((await r.bacaHasil(a.id,0,10,false,'a'))[0].catatanManual,'A only');
      assert.equal((await r.bacaHasil(c.id,0,10,false,'c'))[0].catatanManual,null);
      assert.equal((await r.daftarMaster()).length,1);
      await assert.rejects(r.daftarSesi(), {status:401});
      await assert.rejects(r.bacaHasil(a.id), {status:401});
      await assert.rejects(r.cocokkan({...input, batchId:'missing-owner'}), {status:401});
    `], { cwd: dir, env: { ...process.env, DATABASE_URL: "", NODE_ENV: "test" }, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
