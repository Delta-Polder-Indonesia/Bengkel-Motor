/**
 * Data dan aturan modul Servis: motor yang menginap di toko karena pekerjaan
 * besar (misalnya turun mesin), status pengerjaan, biaya jasa, dan rekap jasa
 * yang menjadi hak mekanik.
 *
 * Semua fungsi di sini murni: menerima daftar yang ada dan mengembalikan
 * daftar baru tanpa menyentuh localStorage. Penyimpanannya ada di
 * `servisStorage.ts` dengan kunci tersendiri, `bengkel.servis.v1`.
 *
 * Hitungan yang dipakai sekarang mengikuti kebiasaan umum bengkel kecil:
 * biaya jasa servis menginap menjadi milik mekanik yang mengerjakan (100
 * persen), sedangkan potongan sewa lapak disiapkan sebagai angka nol dan baru
 * diaktifkan setelah pemilik punya hasil survei lapangan. Modul ini tidak
 * memotong stok dan tidak menulis nota; sparepart tetap lewat Kasir saat
 * pelanggan membayar.
 */
import type { MekanikBengkel } from "./mekanik";

/** Status pengerjaan satu antrian servis. */
export type StatusServis = "Menunggu" | "Dikerjakan" | "Selesai";

export const STATUS_SERVIS: StatusServis[] = [
  "Menunggu",
  "Dikerjakan",
  "Selesai",
];

export interface AntrianServis {
  /** Kode antrian, mis. SRV-01. */
  id: string;
  nopol: string;
  motor: string;
  keluhan: string;
  /** Nama mekanik dari daftar mekanik aktif saat antrian dibuat. */
  mekanik: string;
  /** Estimasi biaya jasa servis dalam rupiah (bebas pajak, tanpa diskon). */
  estimasi: number;
  status: StatusServis;
  /** Waktu motor masuk (antrian dibuat) dalam ISO. */
  dibuatPada: string;
  /** Waktu motor dinyatakan selesai dan keluar toko dalam ISO; kosong bila
   * masih di toko. */
  selesaiPada?: string;
  /** Waktu terakhir dikirim ke Kasir dalam ISO; kosong bila belum pernah. */
  dikirimPada?: string;
}

/** Data yang dikirim ke Kasir supaya footer langsung terisi. */
export interface KirimanServisKasir {
  /** Nomor unik setiap pengiriman agar Kasir hanya menerapkannya sekali. */
  token: number;
  antrianId: string;
  mekanik: string;
  jasaServis: number;
}

/** Kode antrian berikutnya, mis. SRV-03 dari SRV-01 dan SRV-02. */
export function idAntrianBerikutnya(daftar: AntrianServis[]): string {
  const tertinggi = daftar.reduce((angka, item) => {
    const cocok = item.id.match(/(\d+)$/);
    return cocok ? Math.max(angka, Number.parseInt(cocok[1], 10)) : angka;
  }, 0);
  return `SRV-${String(tertinggi + 1).padStart(2, "0")}`;
}

/** Status berikutnya pada alur Menunggu, Dikerjakan, Selesai. */
export function statusBerikutnya(status: StatusServis): StatusServis {
  if (status === "Menunggu") return "Dikerjakan";
  if (status === "Dikerjakan") return "Selesai";
  return "Selesai";
}

/** Label aksi untuk memindahkan antrian ke status berikutnya. */
export function labelAksiStatus(status: StatusServis): string {
  if (status === "Menunggu") return "Mulai Kerjakan";
  if (status === "Dikerjakan") return "Selesai & Keluar";
  return "Selesai";
}

/**
 * Tandai motor selesai dan keluar toko: status menjadi Selesai dan waktu
 * keluarnya dicatat agar rekap jasa harian memakai tanggal yang benar.
 */
export function selesaikanAntrian(
  daftar: AntrianServis[],
  id: string,
  waktu: string,
): AntrianServis[] {
  return daftar.map((item) =>
    item.id === id ? { ...item, status: "Selesai", selesaiPada: waktu } : item,
  );
}

/** Urutan status untuk pengurutan dan filter. */
export function urutanStatus(status: StatusServis): number {
  return STATUS_SERVIS.indexOf(status);
}

/** Ubah status satu antrian; daftar lama tidak diubah. */
export function ubahStatusAntrian(
  daftar: AntrianServis[],
  id: string,
  status: StatusServis,
): AntrianServis[] {
  return daftar.map((item) => {
    if (item.id !== id) return item;
    const { selesaiPada: _keluar, ...sisa } = item;
    return status === "Selesai" ? { ...item, status } : { ...sisa, status };
  });
}

/**
 * Tandai antrian sudah dikirim ke Kasir. Hanya menyimpan waktu pengiriman
 * terakhir; status pengerjaan dan estimasi tidak berubah.
 */
export function tandaiDikirim(
  daftar: AntrianServis[],
  id: string,
  waktu: string,
): AntrianServis[] {
  return daftar.map((item) =>
    item.id === id ? { ...item, dikirimPada: waktu } : item,
  );
}

/** Nama mekanik aktif untuk pilihan pada formulir antrian. */
export function pilihanMekanikServis(mekanik: MekanikBengkel[]): string[] {
  return mekanik
    .filter((item) => item.status === "Aktif")
    .map((item) => item.nama);
}

/** Ringkasan jumlah antrian per status dan total estimasinya. */
export interface RingkasanServis {
  menunggu: number;
  dikerjakan: number;
  selesai: number;
  total: number;
  totalEstimasi: number;
}

export function ringkasanServis(daftar: AntrianServis[]): RingkasanServis {
  return daftar.reduce<RingkasanServis>(
    (ringkasan, item) => ({
      menunggu: ringkasan.menunggu + (item.status === "Menunggu" ? 1 : 0),
      dikerjakan: ringkasan.dikerjakan + (item.status === "Dikerjakan" ? 1 : 0),
      selesai: ringkasan.selesai + (item.status === "Selesai" ? 1 : 0),
      total: ringkasan.total + 1,
      totalEstimasi: ringkasan.totalEstimasi + item.estimasi,
    }),
    {
      menunggu: 0,
      dikerjakan: 0,
      selesai: 0,
      total: 0,
      totalEstimasi: 0,
    },
  );
}

/** Isi kiriman ke Kasir dari satu antrian: mekanik dan biaya jasa saja. */
export function kirimanDariAntrian(
  antrian: AntrianServis,
  token: number,
): KirimanServisKasir {
  return {
    token,
    antrianId: antrian.id,
    mekanik: antrian.mekanik,
    jasaServis: Math.max(0, Math.round(antrian.estimasi)),
  };
}

/** Potongan sewa lapak (%) yang berlaku sekarang. Masih nol karena pemilik
 * bengkel belum punya angka hasil survei lapangan. */
export const POTONGAN_LAPAK_PERSEN = 0;

/** Dua digit dengan awalan nol. */
function duaDigit(angka: number): string {
  return String(angka).padStart(2, "0");
}

/** ISO apa pun menjadi tanggal lokal yyyy-mm-dd; kosong bila tidak valid. */
export function tanggalDariIso(iso: string): string {
  const waktu = new Date(iso);
  if (Number.isNaN(waktu.getTime())) return "";
  return `${waktu.getFullYear()}-${duaDigit(waktu.getMonth() + 1)}-${duaDigit(
    waktu.getDate(),
  )}`;
}

const formatterJamServis = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Jam masuk atau keluar, misalnya 09:15; tanda hubung bila tidak valid. */
export function jamDariIso(iso: string): string {
  const waktu = new Date(iso);
  return Number.isNaN(waktu.getTime())
    ? "-"
    : formatterJamServis.format(waktu);
}

const formatterTanggalServis = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Tanggal ringkas untuk tabel, misalnya 1 Jan 2027. */
export function formatTanggalServis(iso: string): string {
  const waktu = new Date(iso);
  return Number.isNaN(waktu.getTime())
    ? "-"
    : formatterTanggalServis.format(waktu);
}

/** Motor yang masih berada di toko: status belum Selesai. */
export function motorDiToko(daftar: AntrianServis[]): AntrianServis[] {
  return daftar.filter((item) => item.status !== "Selesai");
}

/** Jumlah motor yang masih dikerjakan, dipakai lencana Notifikasi. */
export function jumlahMotorDiToko(daftar: AntrianServis[]): number {
  return motorDiToko(daftar).length;
}

/** Lama motor menginap dalam hari penuh, dihitung dari waktu masuk. */
export function lamaMenginapHari(iso: string, sekarang = new Date()): number {
  const masuk = new Date(iso);
  if (Number.isNaN(masuk.getTime())) return 0;
  const awalMasuk = new Date(
    masuk.getFullYear(),
    masuk.getMonth(),
    masuk.getDate(),
  ).getTime();
  const awalKini = new Date(
    sekarang.getFullYear(),
    sekarang.getMonth(),
    sekarang.getDate(),
  ).getTime();
  return Math.max(0, Math.round((awalKini - awalMasuk) / 86_400_000));
}

/** Satu baris rekap jasa servis menginap per mekanik. */
export interface JasaMenginapMekanik {
  mekanik: string;
  /** Jumlah motor yang sudah dinyatakan selesai dan keluar toko. */
  motorSelesai: number;
  /** Seluruh biaya jasa dari motor yang sudah keluar. */
  totalJasa: number;
  /** Potongan sewa lapak; masih nol sampai angkanya hasil survei. */
  potongan: number;
  /** Jasa yang menjadi hak mekanik. */
  pendapatan: number;
}

/**
 * Rekap jasa servis menginap per mekanik. Hanya motor berstatus Selesai yang
 * dihitung, memakai tanggal keluar (atau tanggal masuk bila data lama belum
 * punya waktu keluar). Nilai barang tidak pernah masuk ke sini karena barang
 * milik toko dan dicatat di Kasir.
 */
export function rekapJasaMenginap(
  daftar: AntrianServis[],
  mekanik: MekanikBengkel[],
  tanggal?: string,
): JasaMenginapMekanik[] {
  const selesai = daftar.filter((item) => {
    if (item.status !== "Selesai") return false;
    if (!tanggal) return true;
    return tanggalDariIso(item.selesaiPada ?? item.dibuatPada) === tanggal;
  });
  const namaUrut = [
    ...mekanik.map((item) => item.nama),
    ...selesai.map((item) => item.mekanik || "Tanpa Mekanik"),
  ];
  const unik = [...new Set(namaUrut)];
  return unik.map((nama) => {
    const milik = selesai.filter(
      (item) => (item.mekanik || "Tanpa Mekanik") === nama,
    );
    const totalJasa = milik.reduce((jumlah, item) => jumlah + item.estimasi, 0);
    const potongan = Math.round((totalJasa * POTONGAN_LAPAK_PERSEN) / 100);
    return {
      mekanik: nama,
      motorSelesai: milik.length,
      totalJasa,
      potongan,
      pendapatan: totalJasa - potongan,
    };
  });
}

/** Jumlah pendapatan jasa dari seluruh baris rekap. */
export function totalJasaMenginap(rekap: JasaMenginapMekanik[]): number {
  return rekap.reduce((jumlah, baris) => jumlah + baris.pendapatan, 0);
}
