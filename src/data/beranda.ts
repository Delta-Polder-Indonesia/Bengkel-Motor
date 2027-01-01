/**
 * Data halaman Beranda (kasir).
 *
 * Beranda bukan katalog terpisah: isinya adalah hasil terbitan tabel atas
 * Stock Barang. Karena itu kolomnya memakai subset skema kanonik yang sama
 * (`src/data/stock.ts`), sehingga nilai di Beranda selalu sama dengan nilai
 * pada tabel atas.
 */

import { KOLOM_KASIR, nilaiStok, type StokField } from "./stock";
import type { Part } from "./tabelbase";

export interface BerandaColumn {
  id: string;
  title: string;
  /** Field sumber nilai; null berarti kolom tambahan buatan pengguna. */
  field: StokField | null;
  weight?: number;
  numeric?: boolean;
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

/** Kolom Beranda awal: skema kasir sebelum pengguna menambah kolom sendiri. */
export const KOLOM_BERANDA_AWAL: BerandaColumn[] = KOLOM_KASIR.map((kolom) => ({
  id: `stok-${kolom.field}`,
  title: kolom.title,
  field: kolom.field,
  weight: kolom.weight,
  numeric: kolom.numeric,
}));

/**
 * Skema Beranda = skema kasir ditambah kolom tambahan yang dibuat pengguna
 * pada area kerja bawah. Kolom tambahan tidak punya field asli sehingga
 * nilainya dibaca dari extraCells barang.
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
  return parts.map((part) => {
    const cells: Record<string, string> = {};
    columns.forEach((column) => {
      cells[column.id] = column.field
        ? nilaiStok(part, column.field)
        : part.extraCells?.[column.id] ?? "";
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
