import { test, expect } from "@playwright/test";
import * as XLSX from "xlsx";

const master = {
  id: "00000000-0000-4000-8000-000000000001",
  nama: "QA Master Sintetis",
  kategori: "TRAFO",
  file: "qa-synthetic.csv",
  total: 2,
  dibuat: "2026-01-01T00:00:00.000Z",
};
const session = {
  id: "00000000-0000-4000-8000-000000000010",
  nama: "QA Sesi Sintetis",
  masterIds: [master.id],
  toleransi: 15,
  total: 1,
  akurat: 1,
  tinjau: 0,
  dikonfirmasi: 0,
  totalMasterAcuan: master.total,
  totalPembanding: 1,
  sertakanSisaMaster: false,
  auditSelesai: false,
  dibuat: "2026-01-01T00:00:00.000Z",
};

async function blockExternalRequests(page) {
  const external = [];
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
      external.push(url.origin);
      await route.abort();
      return;
    }
    await route.continue();
  });
  return external;
}

async function mockWorkspace(page, { onMatch } = {}) {
  await page.route("**/api/saya", (route) =>
    route.fulfill({ json: { email: "demo@simpatik.local" } }),
  );
  await page.route("**/api/master", (route) =>
    route.fulfill({ json: { masters: [master], mode: "demo" } }),
  );
  await page.route("**/api/sesi*", (route) => {
    const hasId = new URL(route.request().url()).searchParams.has("id");
    return route.fulfill({ json: hasId ? { sesi: session, hasil: [] } : { sesi: [] } });
  });
  await page.route("**/api/titik-peta*", (route) =>
    route.fulfill({ json: { points: [], terbatas: false } }),
  );
  if (onMatch) await page.route("**/api/cocokkan", onMatch);
}

async function loginDemo(page) {
  await page.addInitScript(() => {
    localStorage.setItem("simpatik:tutorial:v2:demo%40simpatik.local", "selesai");
  });
  await page.goto("/masuk");
  await expect(page.getByRole("status", { name: "Menyiapkan SIMPATIK" })).toHaveCount(0, { timeout: 10000 });
  await page.getByRole("button", { name: "Buka ruang demo" }).click();
  await expect(page).toHaveURL(/\/ruang-kerja/, { timeout: 5000 });
}

async function uploadSyntheticCsv(dialog) {
  await dialog.getByLabel("Pilih file data").setInputFiles({
    name: "qa-synthetic.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("Deskripsi,Longitude,Latitude\nQA-B-001,107.605,-6.91\n"),
  });
}

test("login demo, import CSV, pilih master, matching sukses", async ({ page }) => {
  const external = await blockExternalRequests(page);
  const consoleErrors = [];
  page.on("pageerror", (error) => consoleErrors.push(error.stack || error.message));
  let matchPayload;
  await mockWorkspace(page, {
    onMatch: async (route) => {
      matchPayload = route.request().postDataJSON();
      await route.fulfill({ json: session });
    },
  });

  await loginDemo(page);
  await page.goto("/ruang-kerja?baru=1");
  const dialog = page.getByRole("dialog", { name: "Mulai pencocokan baru" });
  await expect(dialog).toBeVisible();
  await uploadSyntheticCsv(dialog);
  await expect(dialog.getByRole("combobox", { name: "Sheet", exact: true })).toHaveValue("Data CSV");
  await expect(dialog.getByText("QA-B-001")).toBeVisible();

  await dialog.getByRole("button", { name: "Tambahkan Master Acuan" }).click();
  await dialog.getByRole("button", { name: /QA Master Sintetis/ }).click();
  await expect(dialog.locator(".master-chip")).toHaveCount(1);
  await dialog.getByRole("button", { name: "Mulai pencocokan", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(matchPayload).toMatchObject({ masterIds: [master.id], titik: [{ deskripsi: "QA-B-001", x: 107.605, y: -6.91 }] });
  if (consoleErrors.length) test.info().annotations.push({ type: "browser-error", description: [...new Set(consoleErrors)].join(" | ") });
  if (external.length) test.info().annotations.push({ type: "external-request", description: [...new Set(external)].join(" | ") });
});

test("matching error tetap terlihat lalu retry mengirim payload sama", async ({ page }) => {
  const external = await blockExternalRequests(page);
  let attempts = 0;
  const payloads = [];
  await mockWorkspace(page, {
    onMatch: async (route) => {
      attempts += 1;
      payloads.push(route.request().postDataJSON());
      if (attempts === 1) {
        await route.fulfill({ status: 400, json: { error: "QA synthetic rejection" } });
      } else {
        await route.fulfill({ json: session });
      }
    },
  });

  await loginDemo(page);
  await page.goto("/ruang-kerja?baru=1");
  const dialog = page.getByRole("dialog", { name: "Mulai pencocokan baru" });
  await uploadSyntheticCsv(dialog);
  await dialog.getByRole("button", { name: "Tambahkan Master Acuan" }).click();
  await dialog.getByRole("button", { name: /QA Master Sintetis/ }).click();
  await dialog.getByRole("button", { name: "Mulai pencocokan", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("QA synthetic rejection");
  await expect(dialog.getByRole("button", { name: "Mulai pencocokan", exact: true })).toBeEnabled();
  await dialog.getByRole("button", { name: "Mulai pencocokan", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(attempts).toBe(2);
  expect(payloads[1]).toMatchObject(payloads[0]);
  if (external.length) test.info().annotations.push({ type: "external-request", description: [...new Set(external)].join(" | ") });
});

test("Excel worker parses synthetic multi-sheet fixture and keeps invalid values", async ({ page }) => {
  const external = await blockExternalRequests(page);
  await mockWorkspace(page);
  await loginDemo(page);
  await page.goto("/ruang-kerja?baru=1");
  const dialog = page.getByRole("dialog", { name: "Mulai pencocokan baru" });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([["Deskripsi", "Longitude", "Latitude"], ["QA-B-001", 107.605, -6.91]]), "Data QA");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([["Deskripsi", "Longitude", "Latitude"], ["QA-INVALID", 107.605, -6697219]]), "Invalid QA");
  await dialog.getByLabel("Pilih file data").setInputFiles({
    name: "qa-synthetic.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }),
  });
  await expect(dialog.getByRole("combobox", { name: "Sheet", exact: true })).toHaveValue("Data QA");
  await dialog.getByRole("combobox", { name: "Sheet", exact: true }).selectOption("Invalid QA");
  await expect(dialog.getByRole("region", { name: "Pemeriksaan data" })).toContainText("1 baris perlu diperbaiki");
  await expect(dialog.getByLabel("Latitude baris 2")).toHaveValue("-6697219");
  if (external.length) test.info().annotations.push({ type: "external-request", description: [...new Set(external)].join(" | ") });
});

test("mobile dialog keeps controls reachable and exposes named controls", async ({ page }) => {
  const external = await blockExternalRequests(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await mockWorkspace(page);
  await loginDemo(page);
  await page.goto("/ruang-kerja?baru=1");
  const dialog = page.getByRole("dialog", { name: "Mulai pencocokan baru" });
  await uploadSyntheticCsv(dialog);
  await expect(dialog.getByLabel("Pilih file data")).toBeAttached();
  await expect(dialog.getByRole("button", { name: "Mulai pencocokan", exact: true })).toBeInViewport();
  await expect(dialog.getByLabel("Deskripsi / kode unik")).toBeVisible();
  await expect(dialog.getByLabel("X · Longitude")).toBeVisible();
  await expect(dialog.getByLabel("Y · Latitude")).toBeVisible();
  if (external.length) test.info().annotations.push({ type: "external-request", description: [...new Set(external)].join(" | ") });
});

test("invalid extension is rejected without worker request", async ({ page }) => {
  const external = await blockExternalRequests(page);
  await mockWorkspace(page);
  await loginDemo(page);
  await page.goto("/ruang-kerja?baru=1");
  const dialog = page.getByRole("dialog", { name: "Mulai pencocokan baru" });
  const file = dialog.getByLabel("Pilih file data");
  await file.setInputFiles({
    name: "qa-synthetic.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not a supported import"),
  });
  await expect(dialog.getByRole("alert")).toContainText("Pilih file .csv, .xlsx, atau .xls.");
  await expect(dialog.getByText("Membaca sheet…")).toHaveCount(0);
  if (external.length) test.info().annotations.push({ type: "external-request", description: [...new Set(external)].join(" | ") });
});
