import { test, expect } from "@playwright/test";

async function mockWorkspace(page) {
  await page.route("**/api/saya", (route) => route.fulfill({ json: { email: "demo@simpatik.local" } }));
  const session = { id: "00000000-0000-4000-8000-000000000010", nama: "QA WebGL", masterIds: [], toleransi: 15, total: 0, akurat: 0, tinjau: 0, dikonfirmasi: 0, dibuat: "2026-01-01T00:00:00.000Z" };
  await page.route("**/api/master", (route) => route.fulfill({ json: { masters: [], mode: "demo" } }));
  await page.route("**/api/sesi*", (route) => route.fulfill({ json: new URL(route.request().url()).searchParams.has("id") ? { sesi: session, hasil: [] } : { sesi: [session] } }));
  await page.route("**/api/titik-peta*", (route) => route.fulfill({ json: { points: [], terbatas: false } }));
  await page.addInitScript(() => localStorage.setItem("simpatik:tutorial:v2:demo%40simpatik.local", "selesai"));
  await page.goto("/masuk");
  await page.getByRole("button", { name: "Buka ruang demo" }).click();
  await expect(page).toHaveURL(/\/ruang-kerja/);
  await expect(page.getByRole("region", { name: "Peta koordinat interaktif" })).toBeVisible({ timeout: 15000 });
}

test("context loss keeps workspace available and announces fallback", async ({ page }) => {
  await mockWorkspace(page);
  const map = page.getByRole("region", { name: "Peta koordinat interaktif" });
  await expect(map).toHaveAttribute("data-ready", "true", { timeout: 15000 });
  const lost = await map.evaluate((node) => {
    const canvas = node.querySelector("canvas.maplibregl-canvas");
    const gl = canvas?.getContext("webgl2");
    const extension = gl?.getExtension("WEBGL_lose_context");
    if (!extension) return false;
    window.qaRestoreContext = () => extension.restoreContext();
    extension.loseContext();
    return true;
  });
  expect(lost).toBe(true);
  await expect(page.getByText("Perangkat grafis tidak dapat", { exact: false })).toBeVisible();
  await expect(page.getByRole("grid", { name: "Tabel hasil pencocokan" })).toBeVisible();
});
