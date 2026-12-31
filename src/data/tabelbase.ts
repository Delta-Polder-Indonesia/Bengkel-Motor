/**
 * Data contoh dan konfigurasi Tabelbase dari HTML referensi.
 * Seluruh nilai hanya untuk pratinjau template, bukan data produksi.
 */

export type TabelbaseTabId =
  | "mekanik"
  | "servis"
  | "transaksi"
  | "stok"
  | "sistem";

export interface Mekanik {
  id: string;
  name: string;
  specialty: string;
  phone: string;
  shift: string;
  status: string;
}

export interface MekanikPit {
  pit: string;
  id: string;
  name: string;
  specialty: string;
  status: string;
}

export interface Part {
  code: string;
  name: string;
  category: string;
  stock: number;
  price: string;
  rak: string;
  /** Nama produk/merek dan jenis motor untuk pencarian Beranda. */
  merk?: string;
  motor?: string;
  /** Nilai kolom tambahan Stok yang dibuat pengguna. */
  extraCells?: Record<string, string>;
}

export interface PartOrder {
  no: string;
  code: string;
  name: string;
  /** Nilai stok absolut pada draft; kosong untuk baris manual yang baru dibuat. */
  stock?: number;
  /** Penambahan relatif pada draft; dipakai untuk kontrak Restock lama. */
  qtyAdd?: number;
  supplier: string;
  status: string;
  category?: string;
  price?: string;
  rak?: string;
  merk?: string;
  motor?: string;
  /** Nomor baris saat draft dibuat dari tabel atas. */
  rowNumber?: number;
  /** Baris manual yang ditambahkan langsung dari tombol Collom baru. */
  isNew?: boolean;
  extraCells?: Record<string, string>;
}

export interface ServiceItem {
  antrian: string;
  nopol: string;
  motor: string;
  keluhan: string;
  mekanik: string;
  status: string;
}

export interface MenuFilter {
  val: string;
  label: string;
}

export interface TabelbaseMenuConfig {
  sideItems: string[];
  subTabs: string[];
  filters: MenuFilter[];
  bottomTitle: string;
}

export const spesialisasiMekanikForm = [
  "Mesin & Bore Up",
  "Kelistrikan & Injeksi",
  "CVT & Matic",
  "Kaki-kaki & Rem",
];

export const kategoriPartForm = [
  "Oli & Pelumas",
  "Pengereman",
  "CVT & Transmisi",
  "Pengapian",
];

export const menuConfig: Record<TabelbaseTabId, TabelbaseMenuConfig> = {
  mekanik: {
    sideItems: ["DATA MEKANIK", "ABSENSI & SHIFT", "KOMISI SERVIS", "SPESIALISASI"],
    subTabs: ["Daftar Mekanik", "Penempatan Pit", "Jadwal Kerja", "Evaluasi"],
    filters: [
      { val: "ALL", label: "Semua Spesialisasi" },
      { val: "Mesin & Bore Up", label: "Mesin & Bore Up" },
      { val: "Kelistrikan & Injeksi", label: "Kelistrikan & Injeksi" },
      { val: "CVT & Matic", label: "CVT & Matic" },
    ],
    bottomTitle: "Mekanik Aktif di Pit Bengkel",
  },
  stok: {
    sideItems: ["STOK SPAREPART", "BARANG MASUK", "KATEGORI PART", "SUPPLIER"],
    subTabs: ["Katalog Stok", "Stok Menipis", "Opname Barang", "Harga Jual"],
    filters: [
      { val: "ALL", label: "Semua Kategori" },
      { val: "Oli & Pelumas", label: "Oli & Pelumas" },
      { val: "Pengereman", label: "Pengereman" },
      { val: "CVT & Transmisi", label: "CVT & Transmisi" },
    ],
    bottomTitle: "Daftar Penambahan Stok Barang (Restock)",
  },
  servis: {
    sideItems: ["ANTRIAN SERVIS", "PAKET SERVIS", "DATA MOTOR", "ESTIMASI BIAYA"],
    subTabs: ["Antrian Aktif", "Sedang Dikerjakan", "Selesai Servis", "Booking"],
    filters: [
      { val: "ALL", label: "Semua Status" },
      { val: "Dikerjakan", label: "Sedang Dikerjakan" },
      { val: "Menunggu", label: "Menunggu" },
    ],
    bottomTitle: "Riwayat Servis Selesai Hari Ini",
  },
  transaksi: {
    sideItems: ["KASIR / NOTA", "LAPORAN HARIAN", "PENGELUARAN", "PIUTANG"],
    subTabs: ["Nota Hari Ini", "Pembayaran Tunai", "Transfer / QRIS", "Rekap"],
    filters: [{ val: "ALL", label: "Semua Transaksi" }],
    bottomTitle: "Rincian Item Terjual",
  },
  sistem: {
    sideItems: ["PROFIL BENGKEL", "AKSES USER", "BACKUP DATA", "PRINTER NOTA"],
    subTabs: ["Info Bengkel", "Pengaturan Pajak", "Cetak Struk", "Reset"],
    filters: [{ val: "ALL", label: "Default" }],
    bottomTitle: "Log Aktivitas Sistem",
  },
};

export const mekanikMasterContoh: Mekanik[] = [
  { id: "MK-01", name: "Budi Santoso", specialty: "Mesin & Bore Up", phone: "0812-3456-7890", shift: "Pagi", status: "Tersedia" },
  { id: "MK-02", name: "Agus Setiawan", specialty: "Kelistrikan & Injeksi", phone: "0813-9876-5432", shift: "Pagi", status: "Tersedia" },
  { id: "MK-03", name: "Rian Hidayat", specialty: "CVT & Matic", phone: "0857-1122-3344", shift: "Siang", status: "Tersedia" },
  { id: "MK-04", name: "Dedi Kurniawan", specialty: "Kaki-kaki & Rem", phone: "0821-5566-7788", shift: "Siang", status: "Cuti" },
];

export const mekanikPitContoh: MekanikPit[] = [
  { pit: "PIT 01", id: "MK-01", name: "Budi Santoso", specialty: "Mesin & Bore Up", status: "Aktif Bertugas" },
  { pit: "PIT 02", id: "MK-02", name: "Agus Setiawan", specialty: "Kelistrikan & Injeksi", status: "Aktif Bertugas" },
];

export const partMasterContoh: Part[] = [
  { code: "SP-001", name: "Oli Yamalube Matic 0.8L", category: "Oli & Pelumas", stock: 34, price: "Rp 52.000", rak: "A-01", merk: "Yamalube", motor: "Semua Motor Matic" },
  { code: "SP-002", name: "Oli MPX2 0.8L Honda", category: "Oli & Pelumas", stock: 28, price: "Rp 54.000", rak: "A-02", merk: "Honda", motor: "Beat / Scoopy / Vario" },
  { code: "SP-003", name: "Kampas Rem Depan Vario", category: "Pengereman", stock: 15, price: "Rp 45.000", rak: "B-04", merk: "Nissin", motor: "Honda Vario" },
  { code: "SP-004", name: "V-Belt Set Beat FI", category: "CVT & Transmisi", stock: 8, price: "Rp 135.000", rak: "C-01", merk: "Honda Genuine", motor: "Honda Beat FI" },
  { code: "SP-005", name: "Busi NGK CPR6EA-9", category: "Pengapian", stock: 42, price: "Rp 22.000", rak: "D-03", merk: "NGK", motor: "Beat / Vario / Vixion" },
];

export const partOrderContoh: PartOrder[] = [
  { no: "ORD-01", code: "SP-004", name: "V-Belt Set Beat FI", qtyAdd: 10, rowNumber: 4, merk: "Honda Genuine", motor: "Honda Beat FI", supplier: "PT Astra Otoparts", status: "Menunggu Masuk" },
];

export const serviceQueueContoh: ServiceItem[] = [
  { antrian: "A-001", nopol: "BK 4521 ABC", motor: "Honda Vario 150", keluhan: "Servis Rutin + Ganti Oli", mekanik: "Budi Santoso", status: "Dikerjakan" },
  { antrian: "A-002", nopol: "BK 6789 XYZ", motor: "Yamaha NMAX", keluhan: "CVT Gredek & Cek Rem", mekanik: "Rian Hidayat", status: "Menunggu" },
];

export const serviceHistoryContoh: ServiceItem[] = [
  { antrian: "A-000", nopol: "BK 1122 DEF", motor: "Honda Beat", keluhan: "Ganti Kampas Rem", mekanik: "Agus Setiawan", status: "Selesai" },
];

// Re-export agar import lama dari modul Tabelbase tetap kompatibel.
export type { ArsipTransaksi, KategoriArsip } from "./arsip";
export { arsipPenjualanContoh } from "./arsip";
