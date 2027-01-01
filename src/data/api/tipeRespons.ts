/**
 * Bentuk data yang dipertukarkan dengan API.
 *
 * Tahap 9A hanya menetapkan kontrak: belum ada server yang berjalan. Tipe di
 * sini dipakai bersama oleh `klienApi.ts` dan `repositori/repositoriHttp.ts`
 * supaya bentuk galat, status sesi, dan ringkasan impor migrasi sudah
 * disepakati sebelum endpoint benar-benar ditulis pada 9B dan 9C.
 *
 * Semua tipe bebas pajak: tidak ada kolom pajak, PPN, atau diskon.
 */

/** Peran pengguna pada API; sama dengan matriks hak akses rencana Tahap 9. */
export type PeranPengguna = "admin" | "kasir";

/** Pengguna yang sedang masuk, dipakai untuk menampilkan menu dan hak akses. */
export interface PenggunaApi {
  id: string;
  username: string;
  nama: string;
  peran: PeranPengguna;
}

/** Jawaban `GET /api/auth/me`; null berarti belum ada sesi. */
export interface StatusSesiApi {
  pengguna: PenggunaApi | null;
}

/**
 * Badan galat standar API. `kode` dipakai klien untuk memilih pesan, bukan
 * membandingkan teks `pesan` yang bisa berubah.
 */
export interface ResponsGalat {
  kode: string;
  pesan: string;
  detail?: unknown;
}

/**
 * Kode galat yang sudah disepakati beserta artinya di UI.
 *
 * - `VALIDASI` (400/422): isian ditolak server, tampilkan `pesan`.
 * - `SESI_BERAKHIR` (401): sesi habis, arahkan ke halaman masuk.
 * - `TANPA_AKSES` (403): peran tidak berhak, sembunyikan aksi.
 * - `KONFLIK` (409): stok berubah, nomor nota bentrok, atau antrian sudah
 *   tertagih; keranjang tidak boleh diubah otomatis.
 * - `HANYA_BACA` (405): menulis ke data turunan seperti Pembukuan.
 * - `JARINGAN`: permintaan tidak sampai ke server.
 * - `SERVER` (5xx): galat tak terduga di server.
 */
export type KodeGalatApi =
  | "VALIDASI"
  | "SESI_BERAKHIR"
  | "TANPA_AKSES"
  | "KONFLIK"
  | "HANYA_BACA"
  | "JARINGAN"
  | "SERVER";

/** Jumlah baris per entitas setelah impor migrasi 9C. */
export interface RingkasanImporApi {
  versiSumber: number;
  disimpanPada: string;
  jumlah: {
    parts: number;
    stockMovements: number;
    transactions: number;
    transactionItems: number;
    mechanics: number;
    attendance: number;
    services: number;
    /** Baris kas masuk yang cocok dengan nota; tidak ditulis ulang. */
    kasMasukCocok: number;
    /** Baris kas masuk tanpa nota asal; disimpan sebagai catatan manual. */
    kasMasukManual: number;
    /** Baris arsip yang cocok dengan nota; tidak ditulis ulang. */
    arsipCocok: number;
    /** Baris arsip tanpa nota asal; disimpan sebagai catatan manual. */
    arsipManual: number;
  };
  peringatan: string[];
}
