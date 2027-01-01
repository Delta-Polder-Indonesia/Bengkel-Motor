/**
 * Penjalan migrasi: menerapkan setiap migrasi yang belum tercatat pada
 * `schema_migrations`, berurutan, masing-masing dalam satu transaksi.
 */
import { DAFTAR_MIGRASI, pernyataanMigrasi } from "../migrasi";
import type { BasisData } from "./jenis";

export interface HasilMigrasi {
  diterapkan: string[];
  dilewati: string[];
}

async function pastikanTabelMigrasi(db: BasisData): Promise<void> {
  await db.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       id text PRIMARY KEY,
       diterapkan_pada timestamptz NOT NULL DEFAULT now()
     )`,
  );
}

/** Menjalankan seluruh migrasi yang belum pernah diterapkan. */
export async function jalankanMigrasi(db: BasisData): Promise<HasilMigrasi> {
  await pastikanTabelMigrasi(db);
  const baris = await db.query<{ id: string }>(
    "SELECT id FROM schema_migrations",
  );
  const sudah = new Set(baris.map((item) => item.id));
  const diterapkan: string[] = [];
  const dilewati: string[] = [];

  for (const migrasi of DAFTAR_MIGRASI) {
    if (sudah.has(migrasi.id)) {
      dilewati.push(migrasi.id);
      continue;
    }
    await db.transaksi(async (tx) => {
      for (const pernyataan of pernyataanMigrasi(migrasi.sql)) {
        await tx.query(pernyataan);
      }
      await tx.query("INSERT INTO schema_migrations (id) VALUES ($1)", [
        migrasi.id,
      ]);
    });
    diterapkan.push(migrasi.id);
  }

  return { diterapkan, dilewati };
}
