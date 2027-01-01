/**
 * Skema kanonik Stock Barang.
 *
 * Satu skema dipakai bersama oleh tabel atas (area review) dan halaman
 * Beranda (halaman kasir) agar nilai yang tampil di Beranda selalu dapat
 * diverifikasi pada tabel atas, tanpa pemetaan judul yang berbeda.
 */

import type { Part } from "./tabelbase";

/** Field barang yang dapat tampil sebagai kolom Stock Barang. */
export type StokField =
  | "code"
  | "name"
  | "merk"
  | "motor"
  | "category"
  | "stock"
  | "price"
  | "rak";

export interface KolomStok {
  field: StokField;
  title: string;
  /** Bobot proporsi lebar kolom. */
  weight: number;
  /** Kolom angka (stok dan harga jual) memakai perataan kanan. */
  numeric?: boolean;
}

/** Urutan kolom tabel atas: seluruh data yang ikut diterbitkan ke Beranda. */
export const SKEMA_STOK: KolomStok[] = [
  { field: "code", title: "Kode Part", weight: 0.11 },
  { field: "name", title: "Nama Sparepart", weight: 0.22 },
  { field: "merk", title: "Merk", weight: 0.13 },
  { field: "motor", title: "Tipe Motor", weight: 0.15 },
  { field: "category", title: "Kategori", weight: 0.12 },
  { field: "stock", title: "Stok", weight: 0.09, numeric: true },
  { field: "price", title: "Harga Jual", weight: 0.12, numeric: true },
  { field: "rak", title: "Rak", weight: 0.06 },
];

/**
 * Urutan kolom halaman kasir Beranda. Isinya subset skema di atas: nilai dan
 * judulnya diambil dari sumber yang sama dengan tabel atas.
 */
export const URUTAN_KASIR: StokField[] = [
  "code",
  "name",
  "merk",
  "motor",
  "price",
  "stock",
];

const kolomStok = (field: StokField): KolomStok => {
  const kolom = SKEMA_STOK.find((item) => item.field === field);
  if (!kolom) throw new Error(`Field stok tidak dikenal: ${field}`);
  return kolom;
};

/** Kolom area kerja bawah / kasir berurutan sesuai URUTAN_KASIR. */
export const KOLOM_KASIR: KolomStok[] = URUTAN_KASIR.map(kolomStok);

/**
 * Kolom area kerja bawah: daftar header sama persis dengan tabel atas.
 * `null` menandai kolom "No" yang hanya menampilkan nomor baris, bukan data
 * yang dapat diedit.
 */
export const KOLOM_AREA_KERJA: Array<StokField | null> = [
  null,
  ...SKEMA_STOK.map((kolom) => kolom.field),
];

/** Judul header area kerja bawah, sejajar dengan tabel atas. */
export const JUDUL_AREA_KERJA: string[] = [
  "No",
  ...SKEMA_STOK.map((kolom) => kolom.title),
];

/**
 * Indeks sel area kerja untuk sebuah field. Dipakai pemetaan draft agar
 * perubahan sel tidak bergantung pada urutan kolom di layar.
 */
export function indeksAreaKerja(field: StokField): number {
  return KOLOM_AREA_KERJA.indexOf(field);
}

/** Nilai sel satu field untuk sebuah barang. */
export function nilaiStok(part: Part, field: StokField): string {
  switch (field) {
    case "code":
      return part.code;
    case "name":
      return part.name;
    case "merk":
      return part.merk ?? "-";
    case "motor":
      return part.motor ?? "-";
    case "category":
      return part.category || "Lainnya";
    case "stock":
      return `${part.stock} pcs`;
    case "price":
      return part.price || "Rp 0";
    case "rak":
      return part.rak || "-";
  }
}
