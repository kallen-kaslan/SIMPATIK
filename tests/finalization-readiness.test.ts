import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { cekReadiness, cekSchemaKritis } from "../src/lib/readiness";

test("status endpoint reports release version from package manifest", () => {
  const source = readFileSync("src/app/api/status/route.ts", "utf8");
  assert.match(source, /"1\.0\.2"/);
});

test("schema check rejects missing columns required by matching", async () => {
  const result = await cekSchemaKritis(async () => [{ table_name: "hasil_pencocokan", column_name: "id" }]);
  assert.equal(result.siap, false);
  assert.deepEqual(result.kurang, ["hasil_pencocokan.kandidat_master"]);
});

test("schema check accepts matching columns", async () => {
  const result = await cekSchemaKritis(async () => [
    { table_name: "hasil_pencocokan", column_name: "id" },
    { table_name: "hasil_pencocokan", column_name: "kandidat_master" },
  ]);
  assert.deepEqual(result, { siap: true, kurang: [] });
});

test("mode JSON menyatakan siap tanpa probe database", async () => {
  let dipanggil = false;
  const result = await cekReadiness(false, async () => (dipanggil = true));
  assert.equal(result.siap, true);
  assert.equal(result.penyimpanan, "json");
  assert.equal(dipanggil, false);
});

test("mode PostGIS sehat menyatakan siap", async () => {
  const result = await cekReadiness(true, async () => undefined);
  assert.equal(result.siap, true);
  assert.equal(result.penyimpanan, "postgis");
});

test("mode PostGIS gagal menyatakan belum siap tanpa detail error", async () => {
  const result = await cekReadiness(true, async () => {
    throw new Error("ECONNREFUSED 127.0.0.1:5432");
  });
  assert.equal(result.siap, false);
  assert.equal(result.penyimpanan, "postgis");
  assert.equal(JSON.stringify(result).includes("ECONNREFUSED"), false);
});
