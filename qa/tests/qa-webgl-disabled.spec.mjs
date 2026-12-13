import { test, expect } from "@playwright/test";

test.use({ launchOptions: { args: ["--disable-gpu", "--disable-webgl", "--disable-background-networking"] } });

test("WebGL unavailable keeps workspace usable and shows fallback", async ({ page }) => {
  await page.route("**/api/saya", (route) => route.fulfill({ json: { email: "demo@simpatik.local" } }));
  const session = { id: "00000000-0000-4000-8000-000000000010", nama: "QA WebGL", masterIds: [], toleransi: 15, total: 0, akurat: 0, tinjau: 0, dikonfirmasi: 0, dibuat: "2026-01-01T00:00:00.000Z" };
  await page.route("**/api/master", (route) => route.fulfill({ json: { masters: [], mode: "demo" } }));
  await page.route("**/api/sesi*", (route) => route.fulfill({ json: new URL(route.request().url()).searchParams.has("id") ? { sesi: session, hasil: [] } : { sesi: [session] } }));
  await page.route("**/api/titik-peta*", (route) => route.fulfill({ json: { points: [], terbatas: false } }));
  await page.addInitScript(() => localStorage.setItem("simpatik:tutorial:v2:demo%40simpatik.local", "selesai"));
  await page.goto("/masuk");
  await page.getByRole("button", { name: "Buka ruang demo" }).click();
  await expect(page.getByRole("region", { name: "Peta koordinat interaktif" })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("WebGL tidak tersedia", { exact: false })).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole("grid", { name: "Tabel hasil pencocokan" })).toBeVisible();
});
