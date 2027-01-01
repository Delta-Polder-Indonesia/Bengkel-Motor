/**
 * Kontrak akses database.
 *
 * Semua kode domain memakai `Db` ini, bukan `pg` langsung. Dengan begitu
 * pengujian bisa memakai PostgreSQL tiruan (pg-mem) tanpa mengubah kode.
 */
export interface Db {
  /** Menjalankan satu pernyataan SQL dan mengembalikan baris hasilnya. */
  query<B = Record<string, unknown>>(
    teks: string,
    nilai?: unknown[],
  ): Promise<B[]>;
}

export interface BasisData extends Db {
  /**
   * Menjalankan satu blok kerja dalam transaksi. `serializable` dipakai untuk
   * pemotongan stok dan penerbitan nomor nota.
   */
  transaksi<T>(
    kerja: (tx: Db) => Promise<T>,
    opsi?: { serializable?: boolean },
  ): Promise<T>;
  tutup(): Promise<void>;
}

/** Kode galat PostgreSQL yang sering ditangani domain. */
export const GALAT_PG = {
  UNIK: "23505",
  FOREIGN_KEY: "23503",
  CHECK: "23514",
  SERIALISASI: "40001",
  DEADLOCK: "40P01",
} as const;

/** Kode galat dari sebuah error database, atau string kosong. */
export function kodeGalatDatabase(galat: unknown): string {
  if (galat && typeof galat === "object" && "code" in galat) {
    const kode = (galat as { code?: unknown }).code;
    return typeof kode === "string" ? kode : "";
  }
  return "";
}
