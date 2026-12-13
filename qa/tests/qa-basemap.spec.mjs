import { test, expect } from "@playwright/test";

import { crc32, deflateSync } from "node:zlib";
const tile = (color) => {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const length = Buffer.alloc(4), checksum = Buffer.alloc(4);
    length.writeUInt32BE(data.length); checksum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, checksum]);
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(256); header.writeUInt32BE(256, 4); header[8] = 8; header[9] = 2;
  const rows = Buffer.alloc(256 * (1 + 256 * 3));
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) rows.set(color, y * 769 + 1 + x * 3);
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", header), chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
};
const roadPng = tile([225, 235, 220]);
const satellitePng = tile([60, 100, 70]);
const master = { id: "00000000-0000-4000-8000-000000000001", nama: "QA Master", kategori: "QA", file: "qa.csv", total: 1, dibuat: "2026-01-01T00:00:00.000Z" };
const session = { id: "00000000-0000-4000-8000-000000000010", nama: "QA Sesi", masterIds: [master.id], toleransi: 15, total: 1, akurat: 1, tinjau: 0, dikonfirmasi: 0, totalMasterAcuan: 1, totalPembanding: 1, auditSelesai: false, dibuat: "2026-01-01T00:00:00.000Z" };
const result = { id: "00000000-0000-4000-8000-000000000011", sesiId: session.id, masterId: master.id, kandidatMaster: null, deskripsiA: "QA A", sumber: "QA", ax: 107.605, ay: -6.91, status: "AKURAT", jarak: 0, deskripsiB: "QA B", bx: 107.605, by: -6.91, keputusan: "BELUM_DITINJAU", hasilX: null, hasilY: null, hasilDeskripsi: null, catatanManual: null };

async function setup(page) {
  const pageErrors = [];
  const tileRequests = [];
  page.on("pageerror", (error) => pageErrors.push(error.stack || error.message));
  page.on("request", (request) => {
    if (/tiles\.qa\.invalid/.test(request.url())) tileRequests.push(request.url());
  });
  await page.route("**/api/saya", (route) => route.fulfill({ json: { email: "demo@simpatik.local" } }));
  await page.route("**/api/master", (route) => route.fulfill({ json: { masters: [master], mode: "demo" } }));
  await page.route("**/api/sesi*", (route) => route.fulfill({ json: new URL(route.request().url()).searchParams.has("id") ? { sesi: session, hasil: [result] } : { sesi: [session] } }));
  await page.route("**/api/titik-peta*", (route) => route.fulfill({ json: { points: [
    { id: master.id, x: master.id ? 107.605 : 0, y: -6.91, deskripsi: "QA A", jenis: "master", status: "MASTER" },
    { id: result.id, x: 107.605, y: -6.91, deskripsi: "QA B", jenis: "tinjauan", status: "AKURAT", keputusan: "BELUM_DITINJAU" },
  ], terbatas: false } }));
  await page.route("https://road.tiles.qa.invalid/**", (route) => route.fulfill({ status: 200, contentType: "image/png", body: roadPng }));
  await page.route("https://sat.tiles.qa.invalid/**", (route) => route.fulfill({ status: 200, contentType: "image/png", body: satellitePng }));
  await page.addInitScript(() => localStorage.setItem("simpatik:tutorial:v2:demo%40simpatik.local", "selesai"));
  await page.goto("/masuk");
  await page.getByRole("button", { name: "Buka ruang demo" }).click();
  await expect(page).toHaveURL(/\/ruang-kerja/, { timeout: 5000 });
  await page.goto("/ruang-kerja?sesi=00000000-0000-4000-8000-000000000010");
  await expect(page.getByRole("region", { name: "Peta koordinat interaktif" })).toHaveAttribute("data-ready", "true", { timeout: 15000 });
  return { pageErrors, tileRequests };
}

test("road and satellite tiles switch without losing points or attribution", async ({ page }) => {
  test.skip(process.env.QA_TILE_MODE !== "both", "run with QA_TILE_MODE=both");
  const evidence = await setup(page);
  const headers = await page.request.get("/").then((response) => response.headers());
  const csp = headers["content-security-policy"] || "";
  expect(csp).toContain("https://road.tiles.qa.invalid");
  expect(csp).toContain("https://sat.tiles.qa.invalid");
  expect(csp).not.toContain("https://unapproved.tiles.qa.invalid");
  const map = page.getByRole("region", { name: "Peta koordinat interaktif" });
  await expect(map).toHaveAttribute("data-points", "2");
  await expect(page.locator(".map-attribution")).toContainText("QA Road");
  await expect.poll(() => evidence.tileRequests.some((url) => url.startsWith("https://road.tiles.qa.invalid/"))).toBe(true);
  await expect(map).toHaveAttribute("data-tiles-ready", "true");
  expect(evidence.tileRequests.some((url) => url.startsWith("https://sat.tiles.qa.invalid/"))).toBe(false);
  await expect(page.getByRole("status", { name: "Menyiapkan SIMPATIK" })).toHaveCount(0);
  const row = page.getByRole("row").filter({ hasText: "QA B" });
  await row.click();
  await expect(row).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".inspection-card")).toBeVisible();
  await expect(page.locator(".map-inspection-label")).toHaveCount(3);
  await expect(page.locator(".map-inspection-label").filter({ hasText: "A - Master" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ubah peta dasar" })).toBeVisible();
  await page.getByRole("button", { name: "Ubah peta dasar" }).click();
  await expect(map).toHaveAttribute("data-map-mode", "satellite");
  await expect(map).toHaveAttribute("data-points", "2");
  await expect(page.locator(".map-attribution")).toContainText("QA Satellite");
  await expect.poll(() => evidence.tileRequests.some((url) => url.startsWith("https://sat.tiles.qa.invalid/"))).toBe(true);
  await expect(row).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".inspection-card")).toContainText("107.605");
  await page.getByRole("button", { name: "Ubah peta dasar" }).click();
  await expect(map).toHaveAttribute("data-map-mode", "standard");
  await expect(page.locator(".map-attribution")).toContainText("QA Road");
  const denied = await page.evaluate(async () => {
    const violation = new Promise((resolve) => document.addEventListener("securitypolicyviolation", (event) => resolve({ directive: event.effectiveDirective, uri: event.blockedURI }), { once: true }));
    await fetch("https://unapproved.tiles.qa.invalid/test").catch(() => {});
    return violation;
  });
  expect(denied).toMatchObject({ directive: "connect-src", uri: "https://unapproved.tiles.qa.invalid/test" });
  await expect(page.getByText("QA B").first()).toBeAttached();
  expect(evidence.tileRequests.length).toBeGreaterThan(0);
  expect(evidence.pageErrors).toEqual([]);
});

test("one or zero providers keep no switcher and preserve map fallback", async ({ page }) => {
  test.skip(!["road", "none"].includes(process.env.QA_TILE_MODE), "run with QA_TILE_MODE=road or none");
  await setup(page);
  const map = page.getByRole("region", { name: "Peta koordinat interaktif" });
  await expect(map).toHaveAttribute("data-points", "2");
  await expect(page.getByRole("button", { name: "Ubah peta dasar" })).toHaveCount(0);
  await expect(page.locator(".map-attribution")).toContainText(process.env.QA_TILE_MODE === "road" ? "QA Road" : "Tanpa peta dasar");
});

test("tile outage leaves map region and points available", async ({ page }) => {
  test.skip(process.env.QA_TILE_MODE !== "both", "run with QA_TILE_MODE=both");
  await setup(page);
  await page.route("https://road.tiles.qa.invalid/**", (route) => route.abort());
  await page.route("https://sat.tiles.qa.invalid/**", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("region", { name: "Peta koordinat interaktif" })).toHaveAttribute("data-points", "2");
  await expect(page.getByText("Peta dasar belum tersedia.", { exact: false })).toBeVisible({ timeout: 10000 });
});
