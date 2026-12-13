import type { Page } from "@playwright/test";

/** Skenario lama menguji pencocokan satu arah dengan satu sumber. */
export async function pilihMasterAcuan(page: Page, nama?: string) {
  const dialog = page.getByRole("dialog", { name: "Mulai pencocokan baru" });
  const tambah = dialog.getByRole("button", { name: "Tambahkan Master Acuan" });
  await tambah.click();
  const pilihan = dialog.getByRole("group", { name: "Pilih master acuan" });
  const target = nama ? pilihan.getByRole("button", { name: new RegExp(nama) }) : pilihan.getByRole("button", { name: /Master Trafo Jawa Barat/ });
  await (await target.count() ? target.first() : pilihan.getByRole("button").first()).click();
  await tambah.click();
  await dialog.getByRole("checkbox", { name: /Audit 2-Arah/ }).uncheck();
}
