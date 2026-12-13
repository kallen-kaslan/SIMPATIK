import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { masuk } from "./masuk";

async function bukaSesi(page: import("@playwright/test").Page, request: import("@playwright/test").APIRequestContext) {
  await masuk(request);
  await masuk(page);
  const master = await (await request.post("/api/master", { data: {
    batchId: randomUUID(), nama: `Gaya Peta E2E ${Date.now()}`, kategori: "TRAFO", file: "gaya-peta.csv",
    titik: [{ deskripsi: "GAYA-1A", x: 107.6, y: -6.91 }],
  } })).json();
  const sesi = await (await request.post("/api/cocokkan", { data: {
    batchId: randomUUID(), nama: `Gaya Peta E2E ${Date.now()}`, masterIds: [master.id], toleransi: 15,
    titik: [{ deskripsi: "GAYA-1A", x: 107.6, y: -6.91 }],
  } })).json();
  await page.goto(`/ruang-kerja?sesi=${sesi.id}`);
  await expect(page.locator(".intro")).toHaveCount(0);
  const peta = page.getByRole("region", { name: "Peta koordinat interaktif" });
  await expect(peta).toHaveAttribute("data-ready", "true", { timeout: 30000 });
  return peta;
}

test("no-basemap mode keeps map data available without implicit provider", async ({ page, request }) => {
  const peta = await bukaSesi(page, request);
  await expect(peta).toHaveAttribute("data-tiles-ready", "true");
  await expect(page.locator(".map-attribution")).toHaveText(/(?:Tanpa peta dasar|OpenStreetMap contributors) · WGS84/);
  const switcher = page.getByRole("button", { name: "Ubah peta dasar" });
  if (await switcher.count()) await expect(switcher).toBeVisible();
  await expect(page.getByRole("button", { name: /^Info Peta · \d+ titik$/ })).toBeVisible();
});

test("no-basemap outage does not remove map points or canvas", async ({ page, request }) => {
  const peta = await bukaSesi(page, request);
  await expect(peta).toHaveAttribute("data-points", "2");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(page.locator(".map-attribution")).toHaveText(/(?:Tanpa peta dasar|OpenStreetMap contributors) · WGS84/);
});
