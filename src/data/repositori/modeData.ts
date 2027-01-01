/**
 * Pembacaan `VITE_MODE_DATA`.
 *
 * Bawaannya `lokal`, sehingga build tanpa variabel lingkungan tetap memakai
 * localStorage dan seluruh alur Tahap 1-8 berjalan seperti sebelumnya.
 * `server` hanya dipakai saat backend sudah tersedia pada tahap 9D.
 */

import type { ModeData } from "./tipeRepositori";

/** Mode bawaan: penyimpanan di memori browser. */
export const MODE_DATA_BAWAAN: ModeData = "lokal";

/**
 * Menormalkan nilai mentah menjadi `ModeData`. Nilai yang tidak dikenal,
 * kosong, atau salah tipe jatuh ke mode lokal supaya aplikasi tidak pernah
 * mendadak memanggil server yang belum ada.
 */
export function bacaModeData(nilai: unknown): ModeData {
  const teks = typeof nilai === "string" ? nilai.trim().toLowerCase() : "";
  return teks === "server" ? "server" : MODE_DATA_BAWAAN;
}

/** Mode yang sedang aktif menurut variabel lingkungan build. */
export function modeDataAktif(): ModeData {
  return bacaModeData(import.meta.env.VITE_MODE_DATA);
}
