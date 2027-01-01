/**
 * Koneksi PostgreSQL untuk API.
 *
 * `pg` dipakai langsung (bukan ORM) supaya penguncian baris, isolasi
 * transaksi, dan view Pembukuan bisa ditulis apa adanya.
 */
import { Pool, type PoolConfig } from "pg";
import type { BasisData, Db } from "./jenis";

export interface PilihanPool {
  connectionString: string;
  max?: number;
  ssl?: boolean;
}

function bungkusKlien(klien: {
  query: (teks: string, nilai?: unknown[]) => Promise<{ rows: unknown[] }>;
}): Db {
  return {
    query: async <B>(teks: string, nilai?: unknown[]) => {
      const hasil = await klien.query(teks, nilai);
      return hasil.rows as B[];
    },
  };
}

/** Membuat basis data dari kolam koneksi `pg`. */
export function buatBasisDataPg(pilihan: PilihanPool): BasisData {
  const konfigurasi: PoolConfig = {
    connectionString: pilihan.connectionString,
    max: pilihan.max ?? 5,
  };
  if (pilihan.ssl) konfigurasi.ssl = { rejectUnauthorized: false };
  const pool = new Pool(konfigurasi);

  return {
    query: async <B>(teks: string, nilai?: unknown[]) => {
      const hasil = await pool.query(teks, nilai);
      return hasil.rows as B[];
    },
    transaksi: async <T>(
      kerja: (tx: Db) => Promise<T>,
      opsi?: { serializable?: boolean },
    ) => {
      const klien = await pool.connect();
      try {
        await klien.query(
          opsi?.serializable ? "BEGIN ISOLATION LEVEL SERIALIZABLE" : "BEGIN",
        );
        const hasil = await kerja(bungkusKlien(klien));
        await klien.query("COMMIT");
        return hasil;
      } catch (galat) {
        try {
          await klien.query("ROLLBACK");
        } catch {
          // Koneksi sudah bermasalah; galat asli tetap yang dilaporkan.
        }
        throw galat;
      } finally {
        klien.release();
      }
    },
    tutup: async () => {
      await pool.end();
    },
  };
}

/**
 * Membungkus basis data yang tidak punya transaksi sendiri (mis. PostgreSQL
 * tiruan pada pengujian) agar kontraknya tetap sama.
 */
export function buatBasisDataSederhana(db: Db): BasisData {
  return {
    query: db.query,
    transaksi: async (kerja) => kerja(db),
    tutup: async () => undefined,
  };
}
