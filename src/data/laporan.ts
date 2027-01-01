/**
 * Rekap penjualan untuk tab Transaksi.
 *
 * Semua fungsi murni dan hanya membaca riwayat nota Kasir yang sudah LUNAS,
 * jadi membuka laporan tidak mengubah nota, stok, kas masuk, maupun Arsip
 * penjualan. Bengkel ini bebas pajak dan tanpa diskon, sehingga total nota
 * selalu subtotal barang ditambah jasa servis.
 *
 * Toko dan mekanik bekerja sama dengan hitungan personal, jadi ada dua
 * cakupan: buku penjualan barang milik toko (`barisPenjualanBarang`,
 * `rekapBarangHarian`) yang tidak memuat jasa sama sekali, dan laporan harian
 * lengkap (`rekapHarian`) yang memuat barang beserta jasa.
 */
import { jamLokal, tanggalLokal, type NotaKasir } from "./notaKasir";

/** Satu baris rekap untuk satu tanggal. */
export interface BarisLaporan {
  /** Tanggal bentuk YYYY-MM-DD; kosong pada baris total. */
  tanggal: string;
  jumlahNota: number;
  totalQty: number;
  totalPart: number;
  totalJasa: number;
  total: number;
}

const BARIS_KOSONG: BarisLaporan = {
  tanggal: "",
  jumlahNota: 0,
  totalQty: 0,
  totalPart: 0,
  totalJasa: 0,
  total: 0,
};

/** Jumlah qty barang pada satu nota. */
function qtyNota(nota: NotaKasir): number {
  return nota.items.reduce((jumlah, item) => jumlah + item.qty, 0);
}

/** Jumlahkan beberapa baris rekap menjadi satu baris total. */
export function totalBarisLaporan(daftar: BarisLaporan[]): BarisLaporan {
  return daftar.reduce<BarisLaporan>(
    (total, baris) => ({
      tanggal: "",
      jumlahNota: total.jumlahNota + baris.jumlahNota,
      totalQty: total.totalQty + baris.totalQty,
      totalPart: total.totalPart + baris.totalPart,
      totalJasa: total.totalJasa + baris.totalJasa,
      total: total.total + baris.total,
    }),
    { ...BARIS_KOSONG },
  );
}

/** Rekap satu hari dari riwayat nota. */
export function rekapHarian(
  nota: NotaKasir[],
  tanggal: string,
): BarisLaporan {
  const hariIni = nota.filter((baris) => baris.tanggal === tanggal);
  return hariIni.reduce<BarisLaporan>(
    (rekap, baris) => ({
      tanggal,
      jumlahNota: rekap.jumlahNota + 1,
      totalQty: rekap.totalQty + qtyNota(baris),
      totalPart: rekap.totalPart + baris.subtotal,
      totalJasa: rekap.totalJasa + baris.jasaServis,
      total: rekap.total + baris.total,
    }),
    { ...BARIS_KOSONG, tanggal },
  );
}

/** Daftar nota pada satu tanggal, urut dari transaksi paling awal. */
export function notaPadaHari(
  nota: NotaKasir[],
  tanggal: string,
): NotaKasir[] {
  return nota
    .filter((baris) => baris.tanggal === tanggal)
    .sort((a, b) => a.waktu.localeCompare(b.waktu));
}

/** Nomor bulan (0-11) dan tahun dari sebuah ISO yyyy-mm-dd. */
export function bulanDariTanggal(tanggal: string): {
  tahun: number;
  bulan: number;
} {
  const [tahun, bulan] = tanggal.split("-").map(Number);
  return {
    tahun: Number.isFinite(tahun) ? tahun : new Date().getFullYear(),
    bulan: Number.isFinite(bulan) ? bulan - 1 : new Date().getMonth(),
  };
}

/** Rekap harian satu bulan, hanya tanggal yang punya nota, urut naik. */
export function rekapBulanan(
  nota: NotaKasir[],
  tahun: number,
  bulan: number,
): BarisLaporan[] {
  const awalan = `${tahun}-${String(bulan + 1).padStart(2, "0")}`;
  const tanggal = [
    ...new Set(
      nota
        .filter((baris) => baris.tanggal.startsWith(awalan))
        .map((baris) => baris.tanggal),
    ),
  ].sort();
  return tanggal.map((hari) => rekapHarian(nota, hari));
}

/** Daftar bulan yang punya nota, terbaru lebih dulu. */
export function bulanTersedia(
  nota: NotaKasir[],
): Array<{ tahun: number; bulan: number }> {
  const kunci = new Map<string, { tahun: number; bulan: number }>();
  nota.forEach((baris) => {
    const { tahun, bulan } = bulanDariTanggal(baris.tanggal);
    kunci.set(`${tahun}-${bulan}`, { tahun, bulan });
  });
  return [...kunci.values()].sort(
    (a, b) => b.tahun - a.tahun || b.bulan - a.bulan,
  );
}

const JUDUL_CSV = [
  "Tanggal",
  "Jumlah Nota",
  "Total Qty",
  "Total Barang",
  "Total Jasa",
  "Total",
];

/**
 * Teks CSV laporan (pemisah titik koma agar terbaca di Excel Indonesia),
 * ditutup baris total. Angka ditulis tanpa pemisah ribuan.
 */
export function teksCsvLaporan(daftar: BarisLaporan[]): string {
  const baris = daftar.map((item) =>
    [
      item.tanggal,
      item.jumlahNota,
      item.totalQty,
      item.totalPart,
      item.totalJasa,
      item.total,
    ].join(";"),
  );
  const total = totalBarisLaporan(daftar);
  const barisTotal = [
    "TOTAL",
    total.jumlahNota,
    total.totalQty,
    total.totalPart,
    total.totalJasa,
    total.total,
  ].join(";");
  return [JUDUL_CSV.join(";"), ...baris, barisTotal].join("\n");
}

/** Nama berkas CSV laporan bulanan. */
export function namaBerkasLaporan(tahun: number, bulan: number): string {
  const bulanTeks = String(bulan + 1).padStart(2, "0");
  return `laporan-penjualan-${tahun}-${bulanTeks}.csv`;
}

/** Satu baris buku penjualan barang milik toko; tanpa jasa. */
export interface BarisPenjualanBarang {
  nomor: string;
  jam: string;
  /** Total qty barang pada nota. */
  jumlahQty: number;
  /** Nilai barang saja (subtotal nota). */
  nilaiBarang: number;
}

/**
 * Buku penjualan barang toko: hanya nota yang benar-benar berisi barang.
 * Nota jasa saja tidak tampil di sini karena nilai barangnya nol.
 */
export function barisPenjualanBarang(nota: NotaKasir[]): BarisPenjualanBarang[] {
  return nota
    .filter((baris) => baris.subtotal > 0)
    .map((baris) => ({
      nomor: baris.nomor,
      jam: jamLokal(baris.waktu),
      jumlahQty: qtyNota(baris),
      nilaiBarang: baris.subtotal,
    }));
}

/** Ringkasan buku penjualan barang satu hari (tanpa jasa). */
export interface RekapBarangHarian {
  jumlahNota: number;
  totalQty: number;
  nilaiBarang: number;
}

export function rekapBarangHarian(
  nota: NotaKasir[],
  tanggal: string,
): RekapBarangHarian {
  return nota
    .filter((baris) => baris.tanggal === tanggal && baris.subtotal > 0)
    .reduce<RekapBarangHarian>(
      (rekap, baris) => ({
        jumlahNota: rekap.jumlahNota + 1,
        totalQty: rekap.totalQty + qtyNota(baris),
        nilaiBarang: rekap.nilaiBarang + baris.subtotal,
      }),
      { jumlahNota: 0, totalQty: 0, nilaiBarang: 0 },
    );
}

/** Judul kolom CSV buku penjualan barang. */
const JUDUL_CSV_BARANG = [
  "No Nota",
  "Jam",
  "Jumlah Barang",
  "Nilai Barang",
];

/**
 * Teks CSV buku penjualan barang toko; angka tanpa pemisah ribuan dan tanpa
 * kolom jasa, karena nilai jasa bukan milik toko.
 */
export function teksCsvPenjualanBarang(
  daftar: BarisPenjualanBarang[],
): string {
  const baris = daftar.map((item) =>
    [item.nomor, item.jam, item.jumlahQty, item.nilaiBarang].join(";"),
  );
  const total = daftar.reduce(
    (jumlah, item) => ({
      qty: jumlah.qty + item.jumlahQty,
      nilai: jumlah.nilai + item.nilaiBarang,
    }),
    { qty: 0, nilai: 0 },
  );
  const barisTotal = ["TOTAL", "", total.qty, total.nilai].join(";");
  return [JUDUL_CSV_BARANG.join(";"), ...baris, barisTotal].join("\n");
}

/** Nama berkas CSV buku penjualan barang. */
export function namaBerkasPenjualanBarang(tanggal: string): string {
  return `penjualan-barang-${tanggal}.csv`;
}

/** Tanggal hari ini, dipakai panel Transaksi sebagai nilai awal filter. */
export function tanggalAwalLaporan(): string {
  return tanggalLokal();
}
