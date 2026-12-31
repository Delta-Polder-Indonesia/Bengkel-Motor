/**
 * Data contoh inventaris bengkel motor.
 *
 * SELURUH isi file ini adalah DATA CONTOH untuk tahap template — bukan
 * data bengkel nyata. Struktur `jalur` dipakai navigasi kiri sebagai
 * tangga filter: ["Oli", "4 tak", "AHM"] untuk oli, atau ["Rem", "Nissin"]
 * untuk kategori tanpa jenis.
 */

export interface Barang {
  /** Kode barang, unik. */
  kode: string;
  /** Nama barang yang dijual/dipakai di bengkel. */
  nama: string;
  /** Jalur filter dari kategori sampai merek, mis. ["Oli", "Matic", "AHM"]. */
  jalur: string[];
  /** Foto merek opsional, disarankan berukuran 28×28 piksel. */
  fotoMerek?: string;
  /** Tanggal masuk dalam format ISO (yyyy-mm-dd). */
  tanggalMasuk: string;
  /** Jumlah stok saat barang ini pertama kali dicatat masuk. */
  stokMasuk: number;
  /** Sisa stok yang tersedia sekarang. */
  sisaStok: number;
  /** Harga jual satuan dalam Rupiah. */
  harga: number;
}

export const barangContoh: Barang[] = [
  // ---- Oli 4 tak ----
  {
    kode: "OLI-001",
    nama: "Oli Mesin Bebek 20W-40 1L",
    jalur: ["Oli", "4 tak", "Shell Advance"],
    tanggalMasuk: "2026-12-25",
    stokMasuk: 18,
    sisaStok: 12,
    harga: 62000,
  },
  {
    kode: "OLI-002",
    nama: "Oli Mesin 4T 20W-50 1L",
    jalur: ["Oli", "4 tak", "Federal"],
    tanggalMasuk: "2026-12-10",
    stokMasuk: 25,
    sisaStok: 17,
    harga: 55000,
  },
  // ---- Oli 2 tak ----
  {
    kode: "OLI-003",
    nama: "Oli Mesin 2T 0.8L",
    jalur: ["Oli", "2 tak", "Mesran"],
    tanggalMasuk: "2026-12-18",
    stokMasuk: 30,
    sisaStok: 21,
    harga: 38000,
  },
  {
    kode: "OLI-004",
    nama: "Oli Mesin 2T 1L",
    jalur: ["Oli", "2 tak", "Enduro"],
    tanggalMasuk: "2026-12-15",
    stokMasuk: 20,
    sisaStok: 9,
    harga: 72000,
  },
  // ---- Oli Matic ----
  {
    kode: "OLI-005",
    nama: "Oli Mesin Matic 10W-30 0.8L",
    jalur: ["Oli", "Matic", "AHM"],
    tanggalMasuk: "2026-12-28",
    stokMasuk: 24,
    sisaStok: 19,
    harga: 58000,
  },
  {
    kode: "OLI-006",
    nama: "Oli Mesin Matic 10W-40 0.8L",
    jalur: ["Oli", "Matic", "Yamalube"],
    tanggalMasuk: "2026-12-12",
    stokMasuk: 24,
    sisaStok: 24,
    harga: 52000,
  },
  // ---- Oli gardan (samping) ----
  {
    kode: "OLI-007",
    nama: "Oli Gardan Matic 120ml",
    jalur: ["Oli", "Oli gardan", "Federal"],
    tanggalMasuk: "2026-12-20",
    stokMasuk: 40,
    sisaStok: 33,
    harga: 22000,
  },
  {
    kode: "OLI-008",
    nama: "Oli Gardan 80W-90 120ml",
    jalur: ["Oli", "Oli gardan", "Enduro"],
    tanggalMasuk: "2026-12-08",
    stokMasuk: 16,
    sisaStok: 16,
    harga: 26000,
  },
  // ---- Rem ----
  {
    kode: "REM-001",
    nama: "Kampas Rem Depan Cakram",
    jalur: ["Rem", "Nissin"],
    tanggalMasuk: "2026-12-22",
    stokMasuk: 15,
    sisaStok: 6,
    harga: 75000,
  },
  // ---- Filter ----
  {
    kode: "FLT-001",
    nama: "Filter Udara Kering",
    jalur: ["Filter", "Aspira"],
    tanggalMasuk: "2026-12-19",
    stokMasuk: 12,
    sisaStok: 5,
    harga: 52000,
  },
  // ---- Aki ----
  {
    kode: "BTR-001",
    nama: "Aki Kering MF 12V 5Ah",
    jalur: ["Aki", "GS Astra"],
    tanggalMasuk: "2026-12-05",
    stokMasuk: 8,
    sisaStok: 3,
    harga: 215000,
  },
];

/** Kategori utama barang = segmen pertama jalur. */
export const kategoriBarang = (barang: Barang): string => barang.jalur[0];

/** Merek barang = segmen terakhir jalur. */
export const merekBarang = (barang: Barang): string =>
  barang.jalur[barang.jalur.length - 1];

/**
 * Label kategori untuk kolom tabel. Untuk oli, cukup tampilkan jenisnya
 * supaya kata "Oli" tidak diulang; "Oli gardan" ditampilkan sebagai
 * "Gardan". Kategori lain tetap memakai kategori utamanya.
 */
export function labelKategori(barang: Barang): string {
  const [kategori, jenis] = barang.jalur;
  if (kategori === "Oli" && jenis) {
    return jenis === "Oli gardan" ? "Gardan" : jenis;
  }
  return kategori;
}

export const formatRupiah = (nilai: number): string =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(nilai);

const formatterTanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Ubah ISO (yyyy-mm-dd) menjadi "28 Des 2026". */
export const formatTanggal = (iso: string): string => {
  const tanggal = new Date(`${iso}T00:00:00`);
  return Number.isNaN(tanggal.getTime()) ? iso : formatterTanggal.format(tanggal);
};
