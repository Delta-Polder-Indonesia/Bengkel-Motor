import type { Part } from "./tabelbase";

export interface BerandaColumn {
  id: string;
  title: string;
  sourceIndex: number | null;
}

export interface BarangBeranda {
  kode: string;
  nama: string;
  kategori: string;
  merk: string;
  motor: string;
  harga: number;
  stok: number;
  /** Nilai sel yang mengikuti skema kolom Stock Barang saat diterbitkan. */
  cells?: string[];
}

/** Data contoh untuk pencarian harga dan stok pada Beranda. */
export const masterBarang: BarangBeranda[] = [
  { kode: "OL-001", nama: "Oli Mesin MPX2 0.8L Matic", kategori: "Oli & Pelumas", merk: "AHM Oil", motor: "Beat / Scoopy / Vario", harga: 58000, stok: 28 },
  { kode: "OL-002", nama: "Oli Mesin SPX2 0.8L Full Synthetic", kategori: "Oli & Pelumas", merk: "AHM Oil", motor: "Vario 125/150 / PCX", harga: 70000, stok: 16 },
  { kode: "OL-003", nama: "Oli Mesin Yamalube Super Matic 1L", kategori: "Oli & Pelumas", merk: "Yamalube", motor: "NMAX / Aerox / Lexi", harga: 74000, stok: 20 },
  { kode: "OL-004", nama: "Oli Gardan / Gear Matic 120ml", kategori: "Oli & Pelumas", merk: "AHM Oil", motor: "Semua Matic Honda", harga: 18000, stok: 35 },
  { kode: "CV-101", nama: "V-Belt Set + Roller K44", kategori: "CVT & Transmisi", merk: "Honda Genuine", motor: "Beat ESP / Scoopy ESP", harga: 155000, stok: 7 },
  { kode: "CV-102", nama: "V-Belt Only 2DP", kategori: "CVT & Transmisi", merk: "Yamaha Genuine", motor: "NMAX 155 Old", harga: 145000, stok: 5 },
  { kode: "CV-103", nama: "Kampas Ganda / Kopling Otomatis", kategori: "CVT & Transmisi", merk: "Daytona", motor: "Vario 125 / PCX 150", harga: 265000, stok: 4 },
  { kode: "RM-201", nama: "Kampas Rem Depan Cakram (Discpad)", kategori: "Rem & Kaki-kaki", merk: "Nissin", motor: "Beat / Vario / Supra", harga: 48000, stok: 18 },
  { kode: "RM-202", nama: "Kampas Rem Belakang Tromol", kategori: "Rem & Kaki-kaki", merk: "Aspira", motor: "Beat / Vario / Scoopy", harga: 42000, stok: 14 },
  { kode: "RM-203", nama: "Gir Set + Rantai 428H", kategori: "Rem & Kaki-kaki", merk: "SSS", motor: "Vixion / R15 / CB150R", harga: 295000, stok: 6 },
  { kode: "MS-301", nama: "Filter Udara / Saringan Hawa K16", kategori: "Mesin & Pengapian", merk: "Honda Genuine", motor: "Beat FI / Scoopy FI", harga: 52000, stok: 11 },
  { kode: "MS-302", nama: "Busi Standar CPR9EA-9", kategori: "Mesin & Pengapian", merk: "NGK", motor: "Beat / Vario / Vixion", harga: 22000, stok: 30 },
  { kode: "BN-401", nama: "Ban Tubeless 80/90-14 Depan", kategori: "Ban & Velg", merk: "FDR Genzi Pro", motor: "Matic Ring 14", harga: 215000, stok: 9 },
  { kode: "BN-402", nama: "Ban Tubeless 90/90-14 Belakang", kategori: "Ban & Velg", merk: "IRC NR91", motor: "Matic Ring 14", harga: 255000, stok: 8 },
  { kode: "BN-403", nama: "Ban Tubeless 130/70-13 Belakang", kategori: "Ban & Velg", merk: "Maxxis", motor: "Yamaha NMAX", harga: 410000, stok: 3 },
  { kode: "AK-501", nama: "Aki Kering GTZ5S MF", kategori: "Aki & Kelistrikan", merk: "GS Astra", motor: "Beat / Mio / Supra X", harga: 235000, stok: 10 },
  { kode: "AK-502", nama: "Aki Kering GTZ6V (Idling Stop)", kategori: "Aki & Kelistrikan", merk: "Yuasa", motor: "Vario 125/150 / Satria FU", harga: 285000, stok: 5 },
  { kode: "JS-901", nama: "Jasa Servis Ringan + Pembersihan CVT", kategori: "Jasa Servis", merk: "Bengkel", motor: "Semua Motor Matic", harga: 65000, stok: 99 },
  { kode: "JS-902", nama: "Jasa Ganti Kampas Rem / Ganti Oli", kategori: "Jasa Servis", merk: "Bengkel", motor: "Semua Tipe Motor", harga: 15000, stok: 99 },
];

function hargaDariTeks(nilai: string): number {
  const parsed = Number.parseInt(nilai.replace(/[^\d-]/g, ""), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

/** Mengubah katalog Stock Barang dan skema kolomnya menjadi data Beranda. */
export function petakanStockKeBeranda(
  parts: Part[],
  columns: BerandaColumn[] = [],
): BarangBeranda[] {
  return parts.map((part, index) => {
    const baseValues = [
      String(index + 1),
      part.code,
      part.name,
      part.category || "",
      `${part.stock} pcs`,
      part.price || "Rp 0",
      part.rak || "-",
    ];
    return {
      kode: part.code,
      nama: part.name,
      kategori: part.category || "Lainnya",
      merk: "-",
      motor: "-",
      harga: hargaDariTeks(part.price),
      stok: part.stock,
      cells: columns.length > 0
        ? columns.map((column) => column.sourceIndex === null
          ? part.extraCells?.[column.id] ?? ""
          : baseValues[column.sourceIndex] ?? "")
        : undefined,
    };
  });
}
