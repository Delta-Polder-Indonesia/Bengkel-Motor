/**
 * Daftar migrasi database, dijalankan berurutan dan dicatat di
 * `schema_migrations`. Menambah skema berarti menambah entri baru di sini,
 * bukan mengubah entri lama.
 */
import { MIGRASI_001_SKEMA_AWAL } from "./001_skema_awal";
import { MIGRASI_002_VIEW_PEMBUKUAN } from "./002_view_pembukuan";

export interface Migrasi {
  id: string;
  sql: string;
}

/** Migrasi 002 memakai view, jadi didefinisikan di berkas terpisah. */
export const DAFTAR_MIGRASI: Migrasi[] = [
  MIGRASI_001_SKEMA_AWAL,
  MIGRASI_002_VIEW_PEMBUKUAN,
];

/** Memecah berkas migrasi menjadi pernyataan tunggal. */
export function pernyataanMigrasi(sql: string): string[] {
  return sql
    .split(";")
    .map((bagian) => bagian.trim())
    .filter((bagian) => bagian.length > 0);
}
