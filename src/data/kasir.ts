/**
 * Data halaman Kasir (POS): kolom transaksi, tombol keypad, aksi cepat
 * kalkulator, dan pemetaan barang Beranda menjadi baris tagihan.
 *
 * Barang masuk ke kasir dengan mengklik nama barang di Beranda. Kolom
 * identitas tabel kasir memakai skema kolom Beranda yang sama (judul dan
 * urutannya), lalu ditambah empat kolom khusus transaksi.
 */
import { KOLOM_BERANDA_AWAL, type BarangBeranda } from "./beranda";

/** Data barang yang dibutuhkan satu baris tagihan kasir. */
export interface BarisKasir {
  kode: string;
  nama: string;
  kategori: string;
  satuan: string;
  harga: number;
}

/** Satu baris tagihan: data barang ditambah jumlah beli dan diskon item. */
export interface ItemKasir extends BarisKasir {
  qty: number;
  diskon: number;
  /** Nilai sel per id kolom Beranda, termasuk kolom tambahan pengguna. */
  cells: Record<string, string>;
}

/** Kolom khusus transaksi yang ditambahkan setelah kolom Beranda. */
export interface KolomTransaksiKasir {
  id: "qty" | "satuan" | "diskon" | "subtotal";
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
function satuanDariBeranda(barang: BarangBeranda): string {
  const teksStok = barang.cells?.["stok-stock"] ?? "";
  const cocok = teksStok.match(/\d[\d.,]*\s*([A-Za-z]+)/);
  return cocok ? cocok[1] : "pcs";
}

/**
 * Nilai sel Beranda untuk satu barang. Bila baris belum membawa `cells`,
 * nilainya disusun dari skema kolom Beranda awal agar tabel kasir tetap
 * menampilkan kolom yang sama.
 */
function selBeranda(barang: BarangBeranda): Record<string, string> {
  if (barang.cells && Object.keys(barang.cells).length > 0) {
    return { ...barang.cells };
  }
  const sel: Record<string, string> = {};
  KOLOM_BERANDA_AWAL.forEach((kolom, indeks) => {
    if (kolom.nomor) {
      sel[kolom.id] = String(indeks + 1);
      return;
    }
    const nilai: Record<string, string | number> = {
      code: barang.kode,
      name: barang.nama,
      merk: barang.merk,
      motor: barang.motor,
      category: barang.kategori,
      stock: `${barang.stok} pcs`,
      price: barang.harga,
      rak: "-",
    };
    const isi = kolom.field ? nilai[kolom.field] : undefined;
    sel[kolom.id] = isi === undefined ? "" : String(isi);
  });
  return sel;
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
    cells: selBeranda(barang),
  };
}

/** Pilihan mekanik pada footer; "Tanpa Servis" berarti tanpa biaya jasa. */
export const TANPA_SERVIS = "Tanpa Servis";

/**
 * Empat kolom khusus transaksi yang ditambahkan SETELAH kolom Beranda.
 * Kolom 1-9 (No sampai Rak) tidak ditulis di sini: judulnya dibaca langsung
 * dari SKEMA_STOK lewat `KOLOM_BERANDA_AWAL`, jadi tidak mungkin berbeda
 * dengan tabel Beranda. Judul di bawah ini memakai ejaan Indonesia yang
 * sama dengan kolom lain (bukan singkatan "Qty"/"Disc%"/"Tax" warisan
 * prototipe HTML).
 */
export const kolomTransaksiKasir: KolomTransaksiKasir[] = [
  { id: "qty", judul: "Jumlah", rata: "tengah", lebar: "66px" },
  { id: "satuan", judul: "Satuan", rata: "tengah", lebar: "66px" },
  { id: "diskon", judul: "Diskon (%)", rata: "kanan", lebar: "92px" },
  { id: "subtotal", judul: "Subtotal + Pajak", rata: "kanan", lebar: "132px" },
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

/**
 * Tarif pajak sementara untuk kolom Subtotal+Tax. Nilai ini bukan data
 * bengkel: pengaturan pajak resmi nanti dibaca dari menu Sistem
 * (sub-tab "Pengaturan Pajak") dan dikirim sebagai prop `pajak`.
 */
export const PAJAK_KASIR = 0.11;

/**
 * Identitas pada nota. Satu-satunya sumber teks nota supaya tidak ada
 * salinan nama bengkel di dalam komponen kasir. Nanti diisi dari profil
 * bengkel pada menu Pengaturan.
 */
export const IDENTITAS_NOTA = {
  namaBengkel: "BENGKEL MOTOR",
  penutup: "Terima kasih atas kepercayaan Anda!",
};
