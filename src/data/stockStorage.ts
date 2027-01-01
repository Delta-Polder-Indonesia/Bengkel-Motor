/**
 * Penyimpanan demo modul Stok Barang di memori browser (localStorage).
 *
 * Tahap ini belum ada backend/database, jadi tombol Simpan menyimpan keadaan
 * modul ke localStorage agar tidak hilang saat halaman dimuat ulang. Data
 * tersimpan hanya di browser pengguna, bukan di server.
 */

import type { BarangBeranda, BerandaColumn } from "./beranda";
import type { Part, PartOrder } from "./tabelbase";

export const KUNCI_SIMPANAN_STOK = "bengkel.stok-barang.v1";

/** Skema kolom area kerja yang ikut disimpan (bentuknya sama dengan snapshot kolom). */
export interface KolomAreaKerjaSimpanan {
  id: string;
  title: string;
  sourceIndex: number | null;
}

export interface SimpananStok {
  versi: 1;
  disimpanPada: string;
  /** Isi tabel atas (area review). */
  parts: Part[];
  /** Baris area kerja bawah beserta nilai edit yang sudah dibekukan. */
  orders: PartOrder[];
  skemaAreaKerja: KolomAreaKerjaSimpanan[];
  /** Isi tabel atas saat terakhir diterbitkan (dipakai tombol Batal). */
  partsTerbit: Part[];
  /** Skema kolom saat terakhir diterbitkan. */
  skemaTerbit: KolomAreaKerjaSimpanan[];
  /** Tampilan Beranda terakhir yang diterbitkan lewat tombol Terapkan. */
  beranda: {
    columns: BerandaColumn[];
    barang: BarangBeranda[];
  };
}

/** Membaca simpanan; null bila kosong, rusak, atau localStorage diblokir. */
export function bacaSimpananStok(): SimpananStok | null {
  try {
    const mentah = window.localStorage.getItem(KUNCI_SIMPANAN_STOK);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<SimpananStok>;
    if (!data || data.versi !== 1) return null;
    if (!Array.isArray(data.parts) || !Array.isArray(data.orders)) return null;
    const beranda = data.beranda;
    return {
      versi: 1,
      disimpanPada: typeof data.disimpanPada === "string" ? data.disimpanPada : "",
      parts: data.parts,
      orders: data.orders,
      skemaAreaKerja: Array.isArray(data.skemaAreaKerja) ? data.skemaAreaKerja : [],
      partsTerbit: Array.isArray(data.partsTerbit) ? data.partsTerbit : data.parts,
      skemaTerbit: Array.isArray(data.skemaTerbit)
        ? data.skemaTerbit
        : Array.isArray(data.skemaAreaKerja)
          ? data.skemaAreaKerja
          : [],
      beranda: {
        columns: beranda && Array.isArray(beranda.columns) ? beranda.columns : [],
        barang: beranda && Array.isArray(beranda.barang) ? beranda.barang : [],
      },
    };
  } catch {
    return null;
  }
}

/** Menulis simpanan; null bila localStorage tidak tersedia. */
export function tulisSimpananStok(
  isi: Omit<SimpananStok, "versi" | "disimpanPada">,
): SimpananStok | null {
  try {
    const data: SimpananStok = {
      versi: 1,
      disimpanPada: new Date().toISOString(),
      ...isi,
    };
    window.localStorage.setItem(KUNCI_SIMPANAN_STOK, JSON.stringify(data));
    return data;
  } catch {
    return null;
  }
}

/** Menghapus simpanan demo (dipakai bila ingin kembali ke data contoh). */
export function hapusSimpananStok(): void {
  try {
    window.localStorage.removeItem(KUNCI_SIMPANAN_STOK);
  } catch {
    // localStorage opsional; abaikan bila diblokir.
  }
}
