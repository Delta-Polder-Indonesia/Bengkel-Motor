/**
 * Aturan nota versi server.
 *
 * Isinya sengaja sama dengan `src/data/notaKasir.ts`: nomor
 * `TRX-YYYYMMDD-0001`, bebas pajak, dan total = subtotal barang + jasa servis.
 * Versi server menjadi acuan saat mode data `server`, sedangkan versi klien
 * tetap dipakai mode lokal.
 */
import type { ItemNota, NotaKasir } from "../../../src/data/notaKasir";

/** Awalan nomor nota. */
export const PREFIKS_NOTA = "TRX";

/** Tanggal lokal pada zona bengkel, bentuk YYYY-MM-DD. */
export function tanggalDiZona(waktu: Date, zona: string): string {
  const bagian = new Intl.DateTimeFormat("en-CA", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(waktu);
  return bagian;
}

/** Nomor nota dari tanggal dan urutan harian, mis. TRX-20270101-0007. */
export function formatNomorNota(tanggal: string, urutan: number): string {
  const angka = tanggal.replace(/\D/g, "");
  const bulat = Number.isFinite(urutan) && urutan > 0 ? Math.floor(urutan) : 1;
  return `${PREFIKS_NOTA}-${angka}-${String(bulat).padStart(4, "0")}`;
}

export interface HitunganNota {
  subtotal: number;
  total: number;
  kembalian: number;
}

/** Menghitung subtotal, total, dan kembalian dari baris yang sudah berharga. */
export function hitungNota(
  items: ItemNota[],
  jasaServis: number,
  tunai: number,
): HitunganNota {
  const subtotal = items.reduce((jumlah, item) => jumlah + item.subtotal, 0);
  const total = subtotal + jasaServis;
  return { subtotal, total, kembalian: tunai - total };
}

/** Nota lengkap yang dikirim ke klien setelah BAYAR. */
export type NotaServer = NotaKasir;
