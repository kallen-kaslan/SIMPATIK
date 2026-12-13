export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { validasiKonfigurasiProduksi } = await import("./lib/konfigurasi-runtime");
  validasiKonfigurasiProduksi();
}
