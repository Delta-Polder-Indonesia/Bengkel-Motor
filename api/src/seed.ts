/**
 * Seed basis data.
 *
 * Hanya membuat admin pertama dan mengisi data contoh yang sudah ada di
 * `src/data` (master barang, mekanik, profil bengkel). Tidak ada data bengkel
 * nyata yang dikarang di sini.
 */
import { randomUUID } from "node:crypto";
import { mekanikAwal } from "../../src/data/mekanik";
import { PENGATURAN_AWAL } from "../../src/data/sistem";
import { partMasterContoh } from "../../src/data/tabelbase";
import type { BasisData } from "./db/jenis";
import { imporSekali } from "./domain/impor";
import { hashSandi } from "./domain/kripto";
import type { Lingkungan } from "./env";

export interface HasilSeed {
  adminDibuat: boolean;
  ringkasan: Awaited<ReturnType<typeof imporSekali>>;
}

/** Membuat admin pertama bila belum ada, lalu mengisi data contoh. */
export async function seed(
  db: BasisData,
  lingkungan: Lingkungan,
): Promise<HasilSeed> {
  const ada = await db.query<{ id: string }>("SELECT id FROM users LIMIT 1");
  let adminDibuat = false;
  if (ada.length === 0) {
    await db.query(
      `INSERT INTO users (id, username, nama, peran, password_hash)
       VALUES ($1, $2, $3, 'admin', $4)`,
      [
        randomUUID(),
        lingkungan.seedAdminUsername,
        lingkungan.seedAdminNama,
        hashSandi(lingkungan.seedAdminPassword),
      ],
    );
    adminDibuat = true;
  }

  const ditandai = new Date().toISOString();
  const ringkasan = await imporSekali(
    db,
    {
      sistem: { versi: 1, disimpanPada: ditandai, pengaturan: PENGATURAN_AWAL },
      stok: { versi: 1, disimpanPada: ditandai, parts: partMasterContoh },
      mekanik: {
        versi: 1,
        disimpanPada: ditandai,
        mekanik: mekanikAwal(),
        absensi: [],
      },
    },
    null,
  );

  return { adminDibuat, ringkasan };
}
