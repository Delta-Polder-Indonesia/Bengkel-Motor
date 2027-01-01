/**
 * Data halaman Beranda (kasir).
 *
 * Beranda bukan katalog terpisah: isinya adalah hasil terbitan tabel atas
 * Stock Barang. Kolomnya memakai daftar yang sama dengan tabel atas
 * (termasuk kolom "No"), sehingga bentuk dan nilai di Beranda selalu sama
 * dengan tabel atas.
 */

import { SKEMA_STOK, nilaiStok, type StokField } from "./stock";
import type { Part } from "./tabelbase";

export interface BerandaColumn {
  id: string;
  title: string;
  /** Field sumber nilai; null berarti kolom nomor baris atau kolom tambahan. */
  field: StokField | null;
  weight?: number;
  numeric?: boolean;
  /** Kolom "No": nilainya nomor baris, bukan data barang. */
  nomor?: boolean;
}

export interface BarangBeranda {
  kode: string;
  nama: string;
  kategori: string;
  merk: string;
  motor: string;
  harga: number;
  stok: number;
  /** Nilai sel per id kolom, mengikuti skema kolom yang diterbitkan. */
  cells?: Record<string, string>;
}

/** Kolom Beranda: sama dengan header tabel atas (No + skema Stock Barang). */
export const KOLOM_BERANDA_AWAL: BerandaColumn[] = [
  { id: "stok-nomor", title: "No", field: null, nomor: true, weight: 0.05 },
  ...SKEMA_STOK.map((kolom) => ({
    id: `stok-${kolom.field}`,
    title: kolom.title,
    field: kolom.field,
    weight: kolom.weight,
    numeric: kolom.numeric,
  })),
];

/**
 * Skema Beranda = kolom tabel atas ditambah kolom tambahan yang dibuat
 * pengguna pada area kerja bawah. Kolom tambahan tidak punya field asli
 * sehingga nilainya dibaca dari extraCells barang.
 */
export function kolomBeranda(
  kolomTambahan: Array<{ id: string; title: string }> = [],
): BerandaColumn[] {
  const tambahan: BerandaColumn[] = kolomTambahan.map((kolom) => ({
    id: kolom.id,
    title: kolom.title,
    field: null,
  }));
  return [...KOLOM_BERANDA_AWAL, ...tambahan];
}

function hargaDariTeks(nilai: string): number {
  const parsed = Number.parseInt(nilai.replace(/[^\d-]/g, ""), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

/** Mengubah katalog Stock Barang menjadi baris Beranda sesuai skema kolomnya. */
export function petakanStockKeBeranda(
  parts: Part[],
  columns: BerandaColumn[] = KOLOM_BERANDA_AWAL,
): BarangBeranda[] {
  return parts.map((part, index) => {
    const cells: Record<string, string> = {};
    columns.forEach((column) => {
      if (column.nomor) {
        cells[column.id] = String(index + 1);
      } else {
        cells[column.id] = column.field
          ? nilaiStok(part, column.field)
          : part.extraCells?.[column.id] ?? "";
      }
    });
    return {
      kode: part.code,
      nama: part.name,
      kategori: part.category || "Lainnya",
      merk: part.merk ?? "-",
      motor: part.motor ?? "-",
      harga: hargaDariTeks(part.price),
      stok: part.stock,
      cells,
    };
  });
}
