import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gayaBasemap, konfigurasiBasemap, offsetLabelPeta, pesanPetaError, urlBasemap } from "../src/lib/peta";

test("basemap tanpa URL memakai background lokal tanpa source eksternal", () => {
  const style = gayaBasemap(null);
  assert.deepEqual(style.sources, {});
  assert.deepEqual(style.layers.map((layer) => layer.id), ["background"]);
});

test("basemap hanya memakai URL yang diberikan konfigurasi", () => {
  const style = gayaBasemap("https://tiles.internal.test/{z}/{x}/{y}.png");
  assert.deepEqual((style.sources.basemap as { tiles?: string[] }).tiles, ["https://tiles.internal.test/{z}/{x}/{y}.png"]);
});

test("kanvas peta tidak memiliki fallback tile atau label glyph hardcoded", () => {
  const source = readFileSync("src/components/peta/kanvas-peta.tsx", "utf8");
  assert.doesNotMatch(source, /tile\.openstreetmap\.org|arcgisonline\.com/);
  assert.doesNotMatch(source, /A ·|B ·/);
  assert.doesNotMatch(readFileSync("src/lib/peta.ts", "utf8"), /Approved basemap/);
  // Provider switching and visible attribution need browser coverage, not identifier matching.
});

test("URL basemap kosong dinormalisasi menjadi no-basemap", () => {
  assert.equal(urlBasemap("  "), null);
  assert.equal(urlBasemap("https://tiles.internal.test/{z}/{x}/{y}.png"), "https://tiles.internal.test/{z}/{x}/{y}.png");
});

test("URL basemap hanya menerima HTTPS tanpa credential", () => {
  assert.equal(urlBasemap("http://tiles.internal.test/{z}/{x}/{y}.png"), null);
  assert.equal(urlBasemap("https://user:password@tiles.internal.test/{z}/{x}/{y}.png"), null);
  assert.equal(urlBasemap("not-a-url"), null);
});

test("undefined satellite never inherits the road URL", () => {
  const previous = process.env.NEXT_PUBLIC_MAP_TILE_URL;
  process.env.NEXT_PUBLIC_MAP_TILE_URL = "https://road.test/{z}/{x}/{y}.png";
  try {
    assert.equal(urlBasemap(undefined), null);
    assert.equal(konfigurasiBasemap({ jalan: process.env.NEXT_PUBLIC_MAP_TILE_URL, citra: undefined, attributionJalan: "Road", attributionCitra: "Satellite" }).citra, null);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_MAP_TILE_URL;
    else process.env.NEXT_PUBLIC_MAP_TILE_URL = previous;
  }
});

test("tile URL cannot broaden CSP or carry unsupported templates", () => {
  for (const url of [
    "https://*.test/{z}/{x}/{y}.png",
    "https://{s}.test/{z}/{x}/{y}.png",
    "https://tiles.test/{z}/{x}/{y}.png#fragment",
    "https://tiles.test/{z}/{x}/{y}.png\n",
    "https://tiles.test/%7Bz%7D/%7Bx%7D/%7By%7D.png",
  ]) assert.equal(urlBasemap(url), null, url);
  assert.equal(urlBasemap("https://tiles.test/tile?z={z}&x={x}&y={y}"), null);
});

test("label inspeksi memakai offset berbeda agar titik berdekatan terbaca", () => {
  assert.deepEqual(offsetLabelPeta(0), [0, -24]);
  assert.deepEqual(offsetLabelPeta(1), [0, 24]);
  assert.deepEqual(offsetLabelPeta(2), [0, -46]);
});

test("peta memberi fallback ramah saat WebGL atau shader gagal", () => {
  assert.match(pesanPetaError("Compilation error in fragment shader"), /grafis|peta/i);
  assert.match(pesanPetaError("WebGL context lost"), /grafis|peta/i);
  assert.match(pesanPetaError("tile timeout"), /Peta dasar|titik/i);
});

test("konfigurasi basemap membawa attribution tiap provider", () => {
  assert.deepEqual(konfigurasiBasemap({
    jalan: "https://tiles.internal.test/{z}/{x}/{y}.png",
    citra: "https://sat.internal.test/{z}/{x}/{y}.jpg",
    attributionJalan: "Jalan Internal",
    attributionCitra: "Citra Internal",
  }), {
    jalan: { url: "https://tiles.internal.test/{z}/{x}/{y}.png", attribution: "Jalan Internal" },
    citra: { url: "https://sat.internal.test/{z}/{x}/{y}.jpg", attribution: "Citra Internal" },
  });
});
