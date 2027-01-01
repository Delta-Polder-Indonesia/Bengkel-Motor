/**
 * Penyimpanan nota transaksi Kasir di memori browser (localStorage).
 *
 * Kuncinya terpisah dari simpanan stok (`bengkel.transaksi.v1`), sehingga
 * menyimpan nota tidak pernah menimpa `bengkel.stok-barang.v1` dan
 * sebaliknya. Tahap ini belum ada backend, jadi riwayat nota hanya hidup di
 * browser pengguna; pembacaan memakai validasi bentuk agar data rusak atau
 * versi lama tidak menjatuhkan halaman kasir.
 */
import {
  STATUS_NOTA_LUNAS,
  type ItemNota,
  type NotaKasir,
} from "./notaKasir";

export const KUNCI_SIMPANAN_TRANSAKSI = "bengkel.transaksi.v1";

export interface SimpananTransaksi {
  versi: 1;
  disimpanPada: string;
  /** Semua nota lunas, urut sesuai waktu penyimpanan. */
  nota: NotaKasir[];
}

function keAngka(nilai: unknown): number {
  const angka = typeof nilai === "number" ? nilai : Number(nilai);
  return Number.isFinite(angka) ? angka : 0;
}

function keTeks(nilai: unknown): string {
  return typeof nilai === "string" ? nilai : "";
}

/** Satu item nota dari data mentah; null bila bentuknya tidak layak. */
function bacaItem(mentah: unknown): ItemNota | null {
  if (!mentah || typeof mentah !== "object") return null;
  const data = mentah as Partial<ItemNota>;
  const nama = keTeks(data.nama);
  if (!nama) return null;
  const harga = keAngka(data.harga);
  const qty = keAngka(data.qty);
  return {
    kode: keTeks(data.kode),
    nama,
    satuan: keTeks(data.satuan) || "pcs",
    harga,
    qty,
    subtotal: data.subtotal === undefined ? harga * qty : keAngka(data.subtotal),
  };
}

/** Satu nota dari data mentah; null bila nomor atau tanggalnya tidak ada. */
function bacaNota(mentah: unknown): NotaKasir | null {
  if (!mentah || typeof mentah !== "object") return null;
  const data = mentah as Partial<NotaKasir>;
  const nomor = keTeks(data.nomor);
  const tanggal = keTeks(data.tanggal);
  if (!nomor || !tanggal) return null;
  const items = Array.isArray(data.items)
    ? data.items
        .map((item) => bacaItem(item))
        .filter((item): item is ItemNota => item !== null)
    : [];
  const subtotal = keAngka(data.subtotal);
  const jasaServis = keAngka(data.jasaServis);
  return {
    nomor,
    tanggal,
    waktu: keTeks(data.waktu),
    items,
    mekanik: keTeks(data.mekanik),
    jasaServis,
    subtotal,
    total: data.total === undefined ? subtotal + jasaServis : keAngka(data.total),
    tunai: keAngka(data.tunai),
    kembalian: keAngka(data.kembalian),
    status: STATUS_NOTA_LUNAS,
  };
}

/** Membaca simpanan nota; null bila kosong, rusak, atau localStorage diblokir. */
export function bacaSimpananTransaksi(): SimpananTransaksi | null {
  try {
    const mentah = window.localStorage.getItem(KUNCI_SIMPANAN_TRANSAKSI);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<SimpananTransaksi>;
    if (!data || data.versi !== 1 || !Array.isArray(data.nota)) return null;
    return {
      versi: 1,
      disimpanPada: keTeks(data.disimpanPada),
      nota: data.nota
        .map((nota) => bacaNota(nota))
        .filter((nota): nota is NotaKasir => nota !== null),
    };
  } catch {
    return null;
  }
}

/** Menulis seluruh daftar nota; null bila localStorage tidak tersedia. */
export function tulisSimpananTransaksi(
  nota: NotaKasir[],
): SimpananTransaksi | null {
  try {
    const data: SimpananTransaksi = {
      versi: 1,
      disimpanPada: new Date().toISOString(),
      nota,
    };
    window.localStorage.setItem(KUNCI_SIMPANAN_TRANSAKSI, JSON.stringify(data));
    return data;
  } catch {
    return null;
  }
}

/** Menghapus riwayat nota (dipakai bila ingin mulai dari riwayat kosong). */
export function hapusSimpananTransaksi(): void {
  try {
    window.localStorage.removeItem(KUNCI_SIMPANAN_TRANSAKSI);
  } catch {
    // localStorage opsional; abaikan bila diblokir.
  }
}
