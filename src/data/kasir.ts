/**
 * Data halaman Kasir (POS): katalog contoh, kolom tagihan, tombol keypad,
 * dan aksi cepat kalkulator.
 *
 * Catatan integrasi: katalog di bawah masih data contoh untuk pratinjau
 * tata letak. Penyambungan ke master Stok Barang dan proses pembayaran
 * dikerjakan bertahap pada tahap berikutnya.
 */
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

export const katalogKasirContoh: ItemKatalogKasir[] = [
  { kode: "OLI-001", nama: "OLI AHM MPX2 0.8L", kategori: "PART", satuan: "BTL", harga: 54000 },
  { kode: "OLI-002", nama: "OLI GARDAN / TRANSMISI MATIC", kategori: "PART", satuan: "BTL", harga: 18000 },
  { kode: "PRT-001", nama: "KAMPAS REM DEPAN CAKRAM", kategori: "PART", satuan: "SET", harga: 48000 },
  { kode: "PRT-002", nama: "V-BELT + ROLLER KIT ORIGINAL", kategori: "PART", satuan: "SET", harga: 145000 },
  { kode: "PRT-003", nama: "BUSI NGK CPR9EA-9", kategori: "PART", satuan: "PCS", harga: 22000 },
  { kode: "PRT-004", nama: "FILTER UDARA MATIC", kategori: "PART", satuan: "PCS", harga: 42000 },
  { kode: "PRT-005", nama: "AKI KERING GTZ5S 12V", kategori: "PART", satuan: "PCS", harga: 210000 },
];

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
