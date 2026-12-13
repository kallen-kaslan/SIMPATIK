"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Hasil, Master, Sesi } from "@/lib/tipe";
export { tutorialSudahDilihat, tandaiTurSelesai, mulaiUlangTutorial } from "@/lib/tutorial";

export const langkahTur = [
  ["sesi-baru", "Mulai sesi", "Klik Sesi baru untuk membuka impor latihan."],
  ["contoh", "Muat Pembanding B", "Klik Muat contoh latihan. Saat bekerja, pilih file Excel atau CSV Anda sendiri."],
  ["master-acuan", "Buka Master Acuan", "Klik Tambahkan Master Acuan untuk melihat daftar sumber."],
  ["opsi-master", "Pilih sumber", "Klik Master latihan. Pada sesi biasa, Anda bisa memilih lebih dari satu sumber."],
  ["pemetaan", "Periksa pemetaan", "Pastikan X memakai Longitude dan Y memakai Latitude. Toleransi bisa diatur di atasnya."],
  ["cocokkan", "Jalankan latihan", "Klik Mulai pencocokan. Data contoh tidak disimpan ke Gudang Master atau Riwayat."],
  ["tabel", "Tinjau hasil", "Klik baris hasil untuk membuka inspeksi dan melihat posisi B di peta."],
  ["fokus-a", "Lacak Master", "Klik tombol fokus A pada inspeksi untuk memindahkan peta ke titik Master."],
  ["konfirmasi", "Buat keputusan", "Klik Konfirmasi titik B valid. Keputusan latihan hanya berlaku di layar ini."],
  ["ekspor", "Buka ekspor", "Klik Ekspor hasil untuk melihat format dan filter yang tersedia."],
  ["format", "Pilih format hasil", "Coba pilihan format. Unduhan dinonaktifkan untuk sesi latihan."],
] as const;

export const masterLatihan: Master = {
  id: "master-latihan", nama: "Master latihan", kategori: "TRAFO", file: "latihan.csv", total: 1, dibuat: "2026-01-01T00:00:00Z",
};
export const sesiLatihan: Sesi = {
  id: "sesi-latihan", nama: "Sesi latihan · tidak tersimpan", toleransi: 15, masterIds: [masterLatihan.id],
  total: 1, akurat: 1, tinjau: 0, dikonfirmasi: 0, dibuat: masterLatihan.dibuat,
};
export const hasilLatihan: Hasil = {
  id: "hasil-latihan", sesiId: sesiLatihan.id, masterId: "titik-latihan", deskripsiA: "LATIHAN-01", deskripsiB: "LATIHAN-01",
  sumber: masterLatihan.nama, ax: 107.605, ay: -6.91, bx: 107.6051, by: -6.91,
  status: "AKURAT", jarak: 11, hasilX: null, hasilY: null, hasilDeskripsi: null, catatanManual: null, keputusan: "BELUM_DITINJAU",
};

export function TutorialRuangKerja({ indeks, inline = false, onClose, onNext }: {
  indeks: number;
  inline?: boolean;
  onClose: () => void;
  onNext: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const [area, setArea] = useState<DOMRect | null>(null);
  const [target, title, text] = langkahTur[indeks];
  const selesai = indeks === langkahTur.length - 1;
  useEffect(() => {
    const modal = inline ? panel.current?.closest<HTMLElement>(".modal-content") : undefined;
    const scope = modal ?? document.body;
    let aktif: HTMLElement | undefined;
    let frame = 0;
    let terakhir: string | undefined;
    function ukur() {
      const el = Array.from(scope.querySelectorAll<HTMLElement>(`[data-tutorial="${target}"]`)).find((n) => n.getClientRects().length > 0);
      if (aktif !== el) {
        aktif?.removeAttribute("data-tour-active");
        aktif?.removeAttribute("data-tour-inline-active");
        aktif = el;
        aktif?.setAttribute("data-tour-active", "");
        if (inline && aktif) {
          aktif.setAttribute("data-tour-inline-active", "");
          aktif.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
        }
      }
      const rect = el?.getBoundingClientRect();
      const batas = modal?.getBoundingClientRect();
      const body = el?.closest(".modal-body")?.getBoundingClientRect() ?? batas;
      let areaTarget = rect ?? null;
      if (rect && batas && body) {
        const x = Math.max(rect.left - 5, body.left);
        const y = Math.max(rect.top - 5, body.top);
        const kanan = Math.min(rect.right + 5, body.right);
        const bawah = Math.min(rect.bottom + 5, body.bottom);
        areaTarget = kanan > x && bawah > y
          ? new DOMRect(x - batas.left, y - batas.top, kanan - x, bawah - y)
          : null;
      }
      const next = areaTarget ? `${areaTarget.top}:${areaTarget.left}:${areaTarget.width}:${areaTarget.height}` : "";
      if (next !== terakhir) {
        terakhir = next;
        setArea(areaTarget);
      }
    }
    function jadwal() { cancelAnimationFrame(frame); frame = requestAnimationFrame(ukur); }
    ukur();
    const observer = new MutationObserver(jadwal);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", jadwal);
    window.addEventListener("scroll", jadwal, true);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      aktif?.removeAttribute("data-tour-active");
      aktif?.removeAttribute("data-tour-inline-active");
      window.removeEventListener("resize", jadwal);
      window.removeEventListener("scroll", jadwal, true);
    };
  }, [inline, target]);
  const dekatAtas = area && area.top < 150;
  return (
    <aside ref={panel} className={inline ? "guided-tour-inline" : "guided-tour"} aria-label="Tur interaktif Ruang Kerja">
      {area && <div className="guided-tour-spotlight" aria-hidden="true" style={{
        top: area.top - (inline ? 0 : 5), left: area.left - (inline ? 0 : 5),
        width: area.width + (inline ? 0 : 10), height: area.height + (inline ? 0 : 10),
      }} />}
      <div className="guided-tour-card" style={!inline && dekatAtas ? { top: area.bottom + 16, bottom: "auto" } : undefined}>
        <div aria-live="polite">
          <span className="eyebrow">TUR PANDUAN · {indeks + 1} dari {langkahTur.length}</span>
          <h2>{title}</h2><p>{text}</p>
        </div>
        <div className="guided-tour-actions">
          <Button variant={selesai ? "primary" : "secondary"} onClick={onClose}>{selesai ? "Selesai" : "Lewati"}</Button>
          {target === "pemetaan" && <Button onClick={onNext}>Lanjut</Button>}
        </div>
      </div>
    </aside>
  );
}
