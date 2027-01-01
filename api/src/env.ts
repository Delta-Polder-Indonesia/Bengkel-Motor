/**
 * Pembacaan variabel lingkungan API.
 *
 * Semua nilai dibaca sekali di awal proses agar kesalahan konfigurasi
 * ketahuan saat start, bukan saat melayani permintaan.
 */
export interface Lingkungan {
  nodeEnv: "development" | "production" | "test";
  port: number;
  databaseUrl: string;
  sessionSecret: string;
  appOrigin: string;
  allowDemoReset: boolean;
  /** Lama sesi berlaku, dalam jam. */
  sessionJam: number;
  seedAdminUsername: string;
  seedAdminPassword: string;
  seedAdminNama: string;
}

export class KesalahanLingkungan extends Error {
  constructor(pesan: string) {
    super(pesan);
    this.name = "KesalahanLingkungan";
  }
}

function teks(nilai: string | undefined, bawaan = ""): string {
  return typeof nilai === "string" && nilai.trim() ? nilai.trim() : bawaan;
}

function angka(nilai: string | undefined, bawaan: number): number {
  const hasil = Number(nilai);
  return Number.isFinite(hasil) && hasil > 0 ? hasil : bawaan;
}

const SECRET_PANJANG_MINIMAL = 32;

/** Membaca dan memvalidasi lingkungan; melempar bila wajib belum diisi. */
export function bacaLingkungan(
  sumber: NodeJS.ProcessEnv = process.env,
): Lingkungan {
  const nodeEnvRaw = teks(sumber.NODE_ENV, "development");
  const nodeEnv =
    nodeEnvRaw === "production"
      ? "production"
      : nodeEnvRaw === "test"
        ? "test"
        : "development";

  const databaseUrl = teks(sumber.DATABASE_URL);
  if (!databaseUrl) {
    throw new KesalahanLingkungan(
      "DATABASE_URL belum diisi. Contoh: postgres://user:sandi@localhost:5432/bengkel",
    );
  }

  const secretMentah = teks(sumber.SESSION_SECRET);
  if (nodeEnv === "production" && secretMentah.length < SECRET_PANJANG_MINIMAL) {
    throw new KesalahanLingkungan(
      `SESSION_SECRET wajib diisi minimal ${SECRET_PANJANG_MINIMAL} karakter pada produksi.`,
    );
  }

  return {
    nodeEnv,
    port: angka(sumber.PORT, 3001),
    databaseUrl,
    sessionSecret:
      secretMentah ||
      "kunci-pengembangan-lokal-jangan-dipakai-di-produksi-32",
    appOrigin: teks(sumber.APP_ORIGIN, "http://localhost:5173"),
    allowDemoReset: teks(sumber.ALLOW_DEMO_RESET, "false") === "true",
    sessionJam: angka(sumber.SESSION_JAM, 12),
    seedAdminUsername: teks(sumber.SEED_ADMIN_USERNAME, "admin"),
    seedAdminPassword: teks(sumber.SEED_ADMIN_PASSWORD, "admin12345"),
    seedAdminNama: teks(sumber.SEED_ADMIN_NAMA, "Admin Bengkel"),
  };
}
