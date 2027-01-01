/**
 * Titik masuk API.
 *
 * Pemakaian:
 *   node api/dist/main.js            jalankan server
 *   node api/dist/main.js migrasi    terapkan migrasi database
 *   node api/dist/main.js seed       buat admin pertama dan data contoh
 *
 * Dibundel oleh `vite.api.config.ts` menjadi satu berkas ESM.
 */
import { buatApp } from "./app";
import { jalankanMigrasi } from "./db/migrasi";
import { buatBasisDataPg } from "./db/pool";
import { bacaLingkungan } from "./env";
import { seed } from "./seed";

async function utama(): Promise<void> {
  const perintah = (process.argv[2] ?? "serve").trim();
  const lingkungan = bacaLingkungan();
  const db = buatBasisDataPg({
    connectionString: lingkungan.databaseUrl,
    ssl: /sslmode=require/.test(lingkungan.databaseUrl),
  });

  try {
    if (perintah === "migrasi") {
      const hasil = await jalankanMigrasi(db);
      console.log(
        `Migrasi diterapkan: ${hasil.diterapkan.join(", ") || "-"}; dilewati: ${
          hasil.dilewati.join(", ") || "-"
        }`,
      );
      return;
    }

    if (perintah === "seed") {
      await jalankanMigrasi(db);
      const hasil = await seed(db, lingkungan);
      console.log(
        `Seed selesai. Admin baru: ${hasil.adminDibuat ? "ya" : "tidak"}. ` +
          `Parts: ${hasil.ringkasan.jumlah.parts}, mekanik: ${hasil.ringkasan.jumlah.mechanics}.`,
      );
      return;
    }

    await jalankanMigrasi(db);
    const app = buatApp({ db, lingkungan });
    await app.listen({ port: lingkungan.port, host: "0.0.0.0" });
    console.log(`API berjalan di port ${lingkungan.port}`);
  } catch (galat) {
    console.error("API gagal dijalankan:", galat);
    process.exitCode = 1;
  } finally {
    if (perintah === "migrasi" || perintah === "seed") {
      await db.tutup();
    }
  }
}

void utama();
