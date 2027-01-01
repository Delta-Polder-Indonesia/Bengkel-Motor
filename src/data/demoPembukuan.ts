/**
 * Data demo khusus halaman Pembukuan.
 *
 * Tujuannya mengisi kartu-tabel servis tiap mekanik dan baris "Jumlah total"
 * harian supaya tampilan bisa ditinjau tanpa lebih dulu membayar transaksi di
 * Kasir. Data demo ini murni tampilan:
 *
 * - tidak pernah ditulis ke localStorage mana pun, jadi tidak mengotori nota,
 *   kas masuk, arsip penjualan, maupun absensi;
 * - tidak pernah dipakai Kasir, sehingga stok, nomor nota, dan idempotensi
 *   per nomor nota tidak terpengaruh;
 * - hanya dipakai untuk mekanik yang belum punya baris nyata pada tanggal itu,
 *   sehingga data nyata selalu menang dan total mekanik nyata tidak berubah;
 * - otomatis hilang dari layar begitu ada BAYAR nyata untuk mekanik tersebut,
 *   dan seluruh data nyata tetap bisa dibersihkan lewat alur reset demo.
 *
 * Nomor baris demo memakai awalan DEMO supaya tidak mungkin tertukar dengan
 * nomor nota `TRX-YYYYMMDD-0001`. Bengkel ini bebas pajak dan tanpa diskon,
 * jadi nominal jasa dan sparepart ditulis apa adanya.
 *
 * Absensi demo (`DEMO_KEHADIRAN_PEMBUKUAN`) mengisi daftar nama di panel kiri
 * dan dropdown Nama Mekanik di Kasir supaya alurnya bisa ditinjau tanpa
 * mencatat absensi lebih dulu. Absensi nyata selalu menang: begitu satu
 * mekanik dicatat pada tanggal itu, entri demo untuknya tidak dipakai lagi.
 */
import type { AbsensiShift, ShiftKerja } from "./mekanik";
import type { BarisServisMekanik } from "./servisMekanik";

/** Satu baris contoh sebelum tanggal dan waktu dihitung. */
export interface DemoBarisServis {
  /** Kunci unik baris demo, berawalan DEMO. */
  id: string;
  mekanikId: string;
  namaMekanik: string;
  /** Jam selesai bentuk HH:MM. */
  jamSelesai: string;
  sparepart: string;
  biayaJasa: number;
}

/** Contoh pekerjaan hari ini untuk tiga mekanik aktif. */
export const DEMO_SERVIS_PEMBUKUAN: DemoBarisServis[] = [
  {
    id: "DEMO-01",
    mekanikId: "MK-01",
    namaMekanik: "Budi Santoso",
    jamSelesai: "09:15",
    sparepart: "Oli Yamalube Matic 0.8L x1",
    biayaJasa: 25000,
  },
  {
    id: "DEMO-02",
    mekanikId: "MK-01",
    namaMekanik: "Budi Santoso",
    jamSelesai: "11:40",
    sparepart: "Kampas Rem Depan Vario x1",
    biayaJasa: 50000,
  },
  {
    id: "DEMO-03",
    mekanikId: "MK-02",
    namaMekanik: "Agus Setiawan",
    jamSelesai: "10:05",
    sparepart: "Busi NGK CPR6EA-9 x2",
    biayaJasa: 30000,
  },
  {
    id: "DEMO-04",
    mekanikId: "MK-02",
    namaMekanik: "Agus Setiawan",
    jamSelesai: "14:20",
    sparepart: "V-Belt Set Beat FI x1",
    biayaJasa: 75000,
  },
  {
    id: "DEMO-05",
    mekanikId: "MK-03",
    namaMekanik: "Rian Hidayat",
    jamSelesai: "08:30",
    sparepart: "Filter Udara Beat FI x1",
    biayaJasa: 35000,
  },
  {
    id: "DEMO-06",
    mekanikId: "MK-03",
    namaMekanik: "Rian Hidayat",
    jamSelesai: "13:00",
    sparepart: "Roller CVT K44 x3",
    biayaJasa: 60000,
  },
];

/**
 * Baris demo untuk satu tanggal, sudah berbentuk baris tabel servis dengan
 * penanda `demo: true`. Tidak ada penulisan apa pun di sini.
 */
export function barisDemoPembukuan(
  tanggal: string,
): BarisServisMekanik[] {
  return DEMO_SERVIS_PEMBUKUAN.map((baris) => ({
    id: baris.id,
    nomorNota: baris.id,
    tanggal,
    jamSelesai: baris.jamSelesai,
    waktu: `${tanggal}T${baris.jamSelesai}:00`,
    sparepart: baris.sparepart,
    biayaJasa: baris.biayaJasa,
    mekanikId: baris.mekanikId,
    namaMekanik: baris.namaMekanik,
    demo: true,
  }));
}

/** Kehadiran contoh: satu entri per mekanik demo pada tanggal yang dibuka. */
export const DEMO_KEHADIRAN_PEMBUKUAN: {
  mekanikId: string;
  shift: ShiftKerja;
}[] = [
  { mekanikId: "MK-01", shift: "Pagi" },
  { mekanikId: "MK-02", shift: "Pagi" },
  { mekanikId: "MK-03", shift: "Siang" },
];

/**
 * Absensi tampilan untuk satu tanggal: absensi nyata ditambah entri demo
 * untuk mekanik yang belum punya absensi pada tanggal itu. Tidak menulis
 * simpanan apa pun.
 */
export function absensiTampilanPembukuan(
  absensi: AbsensiShift[],
  tanggal: string,
): AbsensiShift[] {
  const sudahAda = new Set(
    absensi
      .filter((item) => item.tanggal === tanggal)
      .map((item) => item.mekanikId),
  );
  const demo = DEMO_KEHADIRAN_PEMBUKUAN.filter(
    (item) => !sudahAda.has(item.mekanikId),
  ).map<AbsensiShift>((item) => ({
    id: `DEMO-ABS-${tanggal}-${item.mekanikId}`,
    tanggal,
    mekanikId: item.mekanikId,
    shift: item.shift,
    status: "Hadir",
  }));
  return demo.length === 0 ? absensi : [...absensi, ...demo];
}
