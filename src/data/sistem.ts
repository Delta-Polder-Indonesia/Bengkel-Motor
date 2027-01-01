/**
 * Data profil bengkel dan pengaturan cetak nota.
 *
 * Profil di sini adalah satu-satunya sumber teks kepala nota Kasir: nama
 * bengkel, alamat, dan kontak yang tampil di struk. Ukuran kertas dipakai
 * aturan `@media print` pada pratinjau nota (58mm atau 80mm).
 *
 * Bengkel ini bebas pajak, jadi tidak ada pengaturan pajak, PPN, atau
 * potongan lain di modul ini maupun pada nota.
 */
import { IDENTITAS_NOTA } from "./kasir";

export type UkuranKertas = "58mm" | "80mm";

export const UKURAN_KERTAS: UkuranKertas[] = ["58mm", "80mm"];

export interface ProfilBengkel {
  nama: string;
  alamat: string;
  kontak: string;
}

export interface PengaturanSistem {
  profil: ProfilBengkel;
  ukuranKertas: UkuranKertas;
}

/**
 * Pengaturan awal memakai nama bengkel yang sudah dipakai nota selama ini,
 * dengan alamat dan kontak kosong sampai diisi di tab Sistem.
 */
export const PENGATURAN_AWAL: PengaturanSistem = {
  profil: {
    nama: IDENTITAS_NOTA.namaBengkel,
    alamat: "",
    kontak: "",
  },
  ukuranKertas: "80mm",
};

/** Lebar kertas dalam satuan CSS, dipakai `@media print`. */
export function lebarKertas(ukuran: UkuranKertas): string {
  return ukuran === "58mm" ? "58mm" : "80mm";
}

/** Keterangan ukuran kertas untuk ditampilkan di tab Sistem. */
export function labelUkuranKertas(ukuran: UkuranKertas): string {
  return ukuran === "58mm"
    ? "58 mm - printer thermal kecil"
    : "80 mm - printer thermal standar";
}

/**
 * Baris kepala nota: nama bengkel selalu ada, alamat dan kontak hanya ikut
 * bila sudah diisi pada profil.
 */
export function barisKepalaNota(profil: ProfilBengkel): string[] {
  const nama = profil.nama.trim() || PENGATURAN_AWAL.profil.nama;
  const alamat = profil.alamat.trim();
  const kontak = profil.kontak.trim();
  return [nama, alamat, kontak].filter((baris) => baris.length > 0);
}

/** Nama profil yang aman dipakai walau isian dikosongkan. */
export function namaProfil(profil: ProfilBengkel): string {
  return profil.nama.trim() || PENGATURAN_AWAL.profil.nama;
}
