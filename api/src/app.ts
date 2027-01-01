/**
 * Perakitan aplikasi Fastify.
 *
 * Berisi CORS terbatas pada `APP_ORIGIN`, pembatas percobaan masuk, dan
 * pendaftaran rute. Fungsi ini tidak mendengarkan port supaya pengujian bisa
 * memakai `app.inject()` tanpa jaringan.
 */
import Fastify, { type FastifyInstance } from "fastify";
import type { BasisData } from "./db/jenis";
import type { Lingkungan } from "./env";
import { ruteApi } from "./rute";

export interface PilihanApp {
  db: BasisData;
  lingkungan: Lingkungan;
}

const BATAS_MASUK = 5;
const JENDELA_MS = 60_000;

export function buatApp(pilihan: PilihanApp): FastifyInstance {
  const app = Fastify({
    logger: pilihan.lingkungan.nodeEnv !== "test",
    bodyLimit: 8 * 1024 * 1024,
  });

  const percobaanMasuk = new Map<string, { jumlah: number; mulai: number }>();

  app.addHook("onRequest", async (permintaan, balasan) => {
    const asal = permintaan.headers.origin;
    if (asal && asal === pilihan.lingkungan.appOrigin) {
      balasan.header("Access-Control-Allow-Origin", asal);
      balasan.header("Access-Control-Allow-Credentials", "true");
      balasan.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      balasan.header(
        "Access-Control-Allow-Headers",
        "Content-Type, X-Requested-With, Idempotency-Key",
      );
      balasan.header("Vary", "Origin");
    }
    if (permintaan.method === "OPTIONS") {
      balasan.code(204).send();
    }

    if (
      permintaan.method === "POST" &&
      permintaan.url.split("?")[0] === "/api/auth/masuk"
    ) {
      const kunci = permintaan.ip || "tanpa-ip";
      const sekarang = Date.now();
      const catatan = percobaanMasuk.get(kunci);
      if (!catatan || sekarang - catatan.mulai > JENDELA_MS) {
        percobaanMasuk.set(kunci, { jumlah: 1, mulai: sekarang });
      } else {
        catatan.jumlah += 1;
        if (catatan.jumlah > BATAS_MASUK) {
          balasan
            .code(429)
            .send({ kode: "VALIDASI", pesan: "Terlalu banyak percobaan masuk." });
        }
      }
    }
  });

  app.register(ruteApi, {
    db: pilihan.db,
    lingkungan: pilihan.lingkungan,
  });

  return app;
}
