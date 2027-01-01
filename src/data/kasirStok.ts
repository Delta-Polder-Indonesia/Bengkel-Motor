/**
 * Aturan stok untuk halaman Kasir.
 *
 * Sumber kebenaran stok tetap master tabel atas (`stockBarang` di
 * `App.tsx`); Beranda hanya tampilan turunannya. Modul ini berisi fungsi
 * murni tanpa efek samping supaya pemotongan stok hanya terjadi di satu
 * tempat (App) dan mudah diuji:
 *
 * - `petaStokBeranda` menyiapkan angka stok yang dilihat kasir di Beranda.
 * - `cekStok` menolak jumlah yang melebihi stok tersedia.
 * - `kurangiStok` menghasilkan daftar part baru dengan stok terpotong.
 *
 * Bengkel ini bebas pajak dan tanpa diskon, jadi jumlah yang dipotong
 * selalu sama dengan qty keranjang.
 */
import type { BarangBeranda } from "./beranda";
import type { ItemKasir } from "./kasir";
import type { Part } from "./tabelbase";

/** Kode part ke stok aktif yang tampil di Beranda. */
export function petaStokBeranda(
  barang: BarangBeranda[],
): Record<string, number> {
  const peta: Record<string, number> = {};
  barang.forEach((item) => {
    peta[item.kode] = item.stok;
  });
  return peta;
}

export interface HasilCekStok {
  boleh: boolean;
  /** Pesan siap tampil saat jumlah ditolak. */
  pesan?: string;
}

interface ArgumenCekStok {
  nama: string;
  /** Jumlah total yang ingin ada di keranjang setelah aksi ini. */
  qtyDiminta: number;
  /** Stok aktif; bila tidak diketahui, validasi dilewati. */
  stokTersedia?: number;
}

/** Validasi satu baris keranjang terhadap stok aktif Beranda. */
export function cekStok({
  nama,
  qtyDiminta,
  stokTersedia,
}: ArgumenCekStok): HasilCekStok {
  if (!Number.isFinite(qtyDiminta) || qtyDiminta <= 0) {
    return { boleh: false, pesan: "Jumlah barang harus lebih dari nol." };
  }
  if (stokTersedia === undefined) return { boleh: true };
  if (stokTersedia <= 0) {
    return { boleh: false, pesan: `Stok ${nama} habis.` };
  }
  if (qtyDiminta > stokTersedia) {
    return {
      boleh: false,
      pesan: `Stok ${nama} tinggal ${stokTersedia}. Jumlah ${qtyDiminta} melebihi stok yang tersedia.`,
    };
  }
  return { boleh: true };
}

/** Hasil penambahan barang dari Beranda ke keranjang kasir. */
export interface HasilTambahKasir {
  berhasil: boolean;
  pesan: string;
}

/**
 * Kurangi stok master sesuai qty keranjang. Daftar part lama tidak diubah;
 * fungsi mengembalikan salinan baru dan stok tidak pernah negatif.
 */
export function kurangiStok(parts: Part[], keranjang: ItemKasir[]): Part[] {
  if (keranjang.length === 0) return parts;
  const qtyPerKode = new Map<string, number>();
  keranjang.forEach((item) => {
    qtyPerKode.set(item.kode, (qtyPerKode.get(item.kode) ?? 0) + item.qty);
  });
  return parts.map((part) => {
    const qty = qtyPerKode.get(part.code);
    if (!qty) return part;
    return { ...part, stock: Math.max(0, part.stock - qty) };
  });
}
