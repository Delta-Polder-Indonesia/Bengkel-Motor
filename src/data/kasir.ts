/**
 * Data halaman Kasir (POS): kolom tagihan, tombol keypad, aksi cepat
 * kalkulator, dan pemetaan barang Beranda menjadi baris tagihan.
 *
 * Barang masuk ke kasir dengan mengklik nama barang di Beranda, sehingga
 * sumber datanya sama dengan tabel yang diterbitkan ke Beranda.
 */
import type { BarangBeranda } from "./beranda";
import { mekanikMasterContoh } from "./tabelbase";

/** Satu baris katalog sparepart yang bisa dijual di kasir. */
export interface ItemKatalogKasir {
  kode: string;
  nama: string;
  kategori: string;
  satuan: string;
  harga: number;
}

/** Satu baris tagihan: katalog ditambah jumlah beli dan diskon item. */
export interface ItemKasir extends ItemKatalogKasir {
  qty: number;
  diskon: number;
}

/** Kolom tabel tagihan pada halaman kasir. */
export interface KolomTagihanKasir {
  id: string;
  judul: string;
  /** Perataan isi sel dan judul kolom. */
  rata: "kiri" | "tengah" | "kanan";
  /** Lebar kolom untuk <colgroup>. */
  lebar: string;
}

export type IdAksiKasir =
  | "cetak"
  | "laci"
  | "uang-pas"
  | "ubah-qty"
  | "hapus"
  | "reset";

/** Tombol aksi cepat kalkulator kasir. */
export interface AksiKasir {
  id: IdAksiKasir;
  label: string;
  /** Varian warna tombol: cetak berwarna biru, bahaya berwarna merah. */
  jenis?: "cetak" | "bahaya";
}

/** Tombol keypad angka kalkulator tunai. */
export interface TombolKeypadKasir {
  id: string;
  label: string;
  /** Digit yang dikirim ke input tunai; kosong berarti tombol aksi. */
  nilai?: string;
  jenis?: "hapus";
}

/** Satuan diambil dari teks stok Beranda, mis. "8 pcs" menjadi "pcs". */
export function satuanDariBeranda(barang: BarangBeranda): string {
  const teksStok = barang.cells?.["stok-stock"] ?? "";
  const cocok = teksStok.match(/\d[\d.,]*\s*([A-Za-z]+)/);
  return cocok ? cocok[1] : "pcs";
}

/** Ubah baris Beranda menjadi satu baris tagihan kasir (qty 1, tanpa diskon). */
export function itemKasirDariBeranda(barang: BarangBeranda): ItemKasir {
  return {
    kode: barang.kode,
    nama: barang.nama,
    kategori: barang.kategori,
    satuan: satuanDariBeranda(barang),
    harga: barang.harga,
    qty: 1,
    diskon: 0,
  };
}

/** Pilihan mekanik pada footer; "Tanpa Servis" berarti tanpa biaya jasa. */
export const TANPA_SERVIS = "Tanpa Servis";

export const mekanikKasirContoh: string[] = [
  TANPA_SERVIS,
  ...mekanikMasterContoh.map((mekanik) => mekanik.name),
];

export const kolomTagihanKasir: KolomTagihanKasir[] = [
  { id: "no", judul: "No", rata: "tengah", lebar: "38px" },
  { id: "kode", judul: "Kode Part", rata: "kiri", lebar: "88px" },
  { id: "nama", judul: "Nama Barang", rata: "kiri", lebar: "30%" },
  { id: "kategori", judul: "Kategori", rata: "tengah", lebar: "70px" },
  { id: "qty", judul: "Qty", rata: "tengah", lebar: "58px" },
  { id: "satuan", judul: "Satuan", rata: "tengah", lebar: "62px" },
  { id: "harga", judul: "Harga", rata: "kanan", lebar: "86px" },
  { id: "diskon", judul: "Disc%", rata: "kanan", lebar: "56px" },
  { id: "subtotal", judul: "Subtotal+Tax", rata: "kanan", lebar: "108px" },
];

export const aksiKasir: AksiKasir[] = [
  { id: "cetak", label: "PRINT NOTA", jenis: "cetak" },
  { id: "laci", label: "BUKA LACI" },
  { id: "uang-pas", label: "UANG PAS" },
  { id: "ubah-qty", label: "EDIT QTY" },
  { id: "hapus", label: "HAPUS ITEM", jenis: "bahaya" },
  { id: "reset", label: "RESET", jenis: "bahaya" },
];

export const tombolKeypadKasir: TombolKeypadKasir[] = [
  { id: "angka-7", label: "7", nilai: "7" },
  { id: "angka-8", label: "8", nilai: "8" },
  { id: "angka-9", label: "9", nilai: "9" },
  { id: "angka-4", label: "4", nilai: "4" },
  { id: "angka-5", label: "5", nilai: "5" },
  { id: "angka-6", label: "6", nilai: "6" },
  { id: "angka-1", label: "1", nilai: "1" },
  { id: "angka-2", label: "2", nilai: "2" },
  { id: "angka-3", label: "3", nilai: "3" },
  { id: "hapus", label: "C", jenis: "hapus" },
  { id: "angka-0", label: "0", nilai: "0" },
  { id: "angka-000", label: "000", nilai: "000" },
];

/** Tarif pajak yang dipakai kolom Subtotal+Tax (PPN 11%). */
export const PAJAK_KASIR = 0.11;
