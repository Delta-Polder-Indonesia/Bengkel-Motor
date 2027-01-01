/**
 * Data dan aturan modul Mekanik: daftar mekanik bengkel, absensi shift
 * harian, dan rekap komisi servis.
 *
 * Semua fungsi di sini murni: menerima daftar yang sudah ada dan
 * mengembalikan daftar baru tanpa menyentuh localStorage. Penyimpanannya ada
 * di `mekanikStorage.ts` dengan kunci tersendiri, `bengkel.mekanik.v1`.
 *
 * Pendapatan jasa hanya dihitung ulang dari riwayat nota Kasir yang sudah
 * LUNAS: seluruh biaya jasa servis milik mekanik yang mengerjakannya,
 * sedangkan nilai barang tetap milik toko. Perhitungan ini tidak menulis apa pun, sehingga total nota, kas
 * masuk Pembukuan, dan isi Arsip penjualan tidak pernah berubah karena
 * membuka tab ini.
 */
import { mekanikMasterContoh } from "./tabelbase";
import type { NotaKasir } from "./notaKasir";

/** Status kerja mekanik; hanya mekanik aktif yang muncul di Kasir. */
export type StatusMekanik = "Aktif" | "Cuti";

/** Shift kerja yang bisa dicatat pada absensi harian. */
export type ShiftKerja = "Pagi" | "Siang" | "Malam";

/** Kehadiran pada satu hari. */
export type StatusKehadiran = "Hadir" | "Izin";

/** Jenis tarif komisi: persen dari jasa servis atau nominal tetap per nota. */
export type JenisKomisi = "persen" | "nominal";

export interface TarifKomisi {
  jenis: JenisKomisi;
  /**
   * Persen dari jasa servis bila jenis "persen", atau rupiah tetap per nota
   * yang punya jasa servis bila jenis "nominal".
   */
  nilai: number;
}

export interface MekanikBengkel {
  /** Kode mekanik, mis. MK-05. */
  id: string;
  nama: string;
  spesialisasi: string;
  telepon: string;
  status: StatusMekanik;
  tarif: TarifKomisi;
}

export interface AbsensiShift {
  /** Kunci unik tanggal dan mekanik: `<tanggal>#<mekanikId>`. */
  id: string;
  /** Tanggal lokal bentuk YYYY-MM-DD. */
  tanggal: string;
  mekanikId: string;
  shift: ShiftKerja;
  status: StatusKehadiran;
}

export const SHIFT_KERJA: ShiftKerja[] = ["Pagi", "Siang", "Malam"];
export const STATUS_KEHADIRAN: StatusKehadiran[] = ["Hadir", "Izin"];

/** Tarif bawaan untuk mekanik baru: 10 persen dari jasa servis. */
export const TARIF_BAWAAN: TarifKomisi = { jenis: "persen", nilai: 10 };

/**
 * Isi awal tab Mekanik memakai nama mekanik yang sudah ada di data contoh
 * Tabelbase supaya dropdown Kasir tidak kosong. Status "Cuti" pada data
 * contoh tetap dibawa apa adanya.
 */
export function mekanikAwal(): MekanikBengkel[] {
  return mekanikMasterContoh.map((mekanik) => ({
    id: mekanik.id,
    nama: mekanik.name,
    spesialisasi: mekanik.specialty,
    telepon: mekanik.phone,
    status: mekanik.status === "Cuti" ? "Cuti" : "Aktif",
    tarif: { ...TARIF_BAWAAN },
  }));
}

/** Hanya mekanik berstatus Aktif. */
export function mekanikAktif(daftar: MekanikBengkel[]): MekanikBengkel[] {
  return daftar.filter((mekanik) => mekanik.status === "Aktif");
}

/**
 * Nama mekanik aktif tanpa melihat absensi. Dropdown Kasir memakai
 * `namaMekanikHadir` di `servisMekanik.ts` yang menambahkan syarat hadir.
 */
export function namaMekanikAktif(daftar: MekanikBengkel[]): string[] {
  return mekanikAktif(daftar).map((mekanik) => mekanik.nama);
}

/** Kode mekanik berikutnya, mis. MK-05 dari daftar MK-01..MK-04. */
export function idMekanikBerikutnya(daftar: MekanikBengkel[]): string {
  const tertinggi = daftar.reduce((angka, mekanik) => {
    const cocok = mekanik.id.match(/(\d+)$/);
    return cocok ? Math.max(angka, Number.parseInt(cocok[1], 10)) : angka;
  }, 0);
  return `MK-${String(tertinggi + 1).padStart(2, "0")}`;
}

/** Kunci absensi satu mekanik pada satu tanggal. */
export function idAbsensi(tanggal: string, mekanikId: string): string {
  return `${tanggal}#${mekanikId}`;
}

/**
 * Catat atau ubah absensi satu mekanik pada satu tanggal. Memakai kunci
 * tanggal+mekanik, jadi menekan catat berkali-kali tidak menambah baris.
 */
export function catatAbsensi(
  daftar: AbsensiShift[],
  data: Omit<AbsensiShift, "id">,
): AbsensiShift[] {
  const id = idAbsensi(data.tanggal, data.mekanikId);
  const baru: AbsensiShift = { ...data, id };
  const posisi = daftar.findIndex((baris) => baris.id === id);
  if (posisi < 0) return [...daftar, baru];
  return daftar.map((baris, indeks) => (indeks === posisi ? baru : baris));
}

/** Hapus absensi satu mekanik pada satu tanggal. */
export function hapusAbsensi(
  daftar: AbsensiShift[],
  tanggal: string,
  mekanikId: string,
): AbsensiShift[] {
  const id = idAbsensi(tanggal, mekanikId);
  return daftar.filter((baris) => baris.id !== id);
}

/** Absensi pada satu tanggal, terurut sesuai urutan daftar mekanik. */
export function absensiPadaTanggal(
  daftar: AbsensiShift[],
  tanggal: string,
): AbsensiShift[] {
  return daftar.filter((baris) => baris.tanggal === tanggal);
}

export interface RingkasanAbsensi {
  hadir: number;
  izin: number;
  belumTercatat: number;
}

/** Ringkasan kehadiran satu tanggal terhadap daftar mekanik aktif. */
export function ringkasanAbsensi(
  daftar: AbsensiShift[],
  tanggal: string,
  mekanik: MekanikBengkel[],
): RingkasanAbsensi {
  const hariIni = absensiPadaTanggal(daftar, tanggal);
  const aktif = mekanikAktif(mekanik);
  const tercatat = aktif.filter((item) =>
    hariIni.some((baris) => baris.mekanikId === item.id),
  ).length;
  return {
    hadir: hariIni.filter((baris) => baris.status === "Hadir").length,
    izin: hariIni.filter((baris) => baris.status === "Izin").length,
    belumTercatat: Math.max(0, aktif.length - tercatat),
  };
}

/** Satu baris pendapatan jasa seorang mekanik. */
export interface RekapPendapatanJasa {
  mekanikId: string;
  nama: string;
  status: StatusMekanik;
  /** Tarif lama; disimpan sebagai tempat kebijakan potongan lapak nanti. */
  tarif: TarifKomisi;
  /** Banyak nota lunas dengan jasa servis yang ditangani mekanik ini. */
  jumlahNota: number;
  /** Total jasa servis dari nota tersebut, tanpa potongan apa pun. */
  totalJasa: number;
  /** Bagian toko (potongan lapak); nol selama kebijakan itu belum berlaku. */
  potongan: number;
  /** Hak mekanik: seluruh jasa servis dikurangi potongan lapak. */
  pendapatan: number;
}

/**
 * Rekap pendapatan jasa dari riwayat nota lunas.
 *
 * Toko dan mekanik bekerja sama, tetapi hitungannya personal: seluruh biaya
 * jasa servis adalah milik mekanik yang mengerjakannya, sedangkan nilai
 * barang menjadi penjualan toko dan tidak pernah masuk ke sini. Nota tanpa
 * biaya jasa tidak menghasilkan pendapatan. Potongan lapak belum berlaku,
 * jadi `potongan` selalu nol dan disiapkan untuk kebijakan berikutnya.
 * `tanggal` opsional membatasi rekap pada satu hari.
 */
export function rekapPendapatanJasa(
  mekanik: MekanikBengkel[],
  nota: NotaKasir[],
  tanggal?: string,
): RekapPendapatanJasa[] {
  return mekanik.map((item) => {
    const notaServis = nota.filter(
      (baris) =>
        baris.mekanik === item.nama &&
        baris.jasaServis > 0 &&
        (!tanggal || baris.tanggal === tanggal),
    );
    const totalJasa = notaServis.reduce(
      (total, baris) => total + baris.jasaServis,
      0,
    );
    return {
      mekanikId: item.id,
      nama: item.nama,
      status: item.status,
      tarif: item.tarif,
      jumlahNota: notaServis.length,
      totalJasa,
      potongan: 0,
      pendapatan: totalJasa,
    };
  });
}

/** Total pendapatan jasa seluruh mekanik pada satu rekap. */
export function totalPendapatanJasa(rekap: RekapPendapatanJasa[]): number {
  return rekap.reduce((jumlah, baris) => jumlah + baris.pendapatan, 0);
}

/** Teks tarif siap tampil, mis. "10 persen" atau "Rp 5.000 per nota". */
export function labelTarif(tarif: TarifKomisi): string {
  if (tarif.jenis === "nominal") {
    const nominal = new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 0,
    }).format(Math.max(0, Math.round(tarif.nilai)));
    return `Rp ${nominal} per nota`;
  }
  return `${tarif.nilai} persen jasa`;
}
