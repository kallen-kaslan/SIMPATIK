import { test, expect } from "@playwright/test";
import { masuk } from "./masuk";

test("hapus master menahan kartu sampai server selesai lalu menghapusnya", async ({ page }) => {
  await masuk(page);
  const master = { id: "master-delete", nama: "Master Hapus Uji", kategori: "TRAFO", total: 8, file: "uji.csv", dibuat: "2026-01-01T00:00:00Z" };
  let mulaiHapus!: () => void;
  let selesaiHapus!: () => void;
  const hapusDimulai = new Promise<void>((resolve) => { mulaiHapus = resolve; });
  const hapusSelesai = new Promise<void>((resolve) => { selesaiHapus = resolve; });
  await page.route((url) => url.pathname === "/api/master", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { masters: [master], mode: "postgis" } });
    if (route.request().method() === "DELETE") {
      mulaiHapus();
      await hapusSelesai;
      return route.fulfill({ json: { ok: true } });
    }
    return route.continue();
  });
  await page.goto("/gudang-master");
  await expect(page.getByRole("article")).toContainText(master.nama);
  await page.getByRole("button", { name: `Hapus ${master.nama}` }).click();
  const dialog = page.getByRole("dialog", { name: "Hapus sumber master" });
  const hapus = dialog.getByRole("button", { name: /Hapus permanen|Menghapus/ });
  await hapus.click();
  await hapusDimulai;
  await expect(hapus).toHaveAttribute("aria-busy", "true");
  await expect(hapus).toContainText("Menghapus");
  await expect(page.locator("article")).toContainText(master.nama);
  selesaiHapus();
  await expect(dialog).not.toBeVisible({ timeout: 3000 });
  await expect(page.locator("article")).toHaveCount(0);
});
