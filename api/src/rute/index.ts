/**
 * Rute API Tahap 9.
 *
 * Semua rute data wajib sesi; hak tulis mengikuti matriks Admin/Kasir:
 * - Kasir: BAYAR (POST /api/transactions), ubah antrian servis, membaca semua.
 * - Admin: master barang, mekanik, profil bengkel, impor migrasi.
 *
 * Bentuk balasan data mengikuti simpanan localStorage Tahap 1-8
 * (`versi`, `disimpanPada`, dan isinya), sehingga klien yang berpindah mode
 * tidak perlu mengubah pembacaan state.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ZodType } from "zod";
import { ZodError } from "zod";
import type { BasisData } from "../db/jenis";
import type { Lingkungan } from "../env";
import { imporSekali, type PayloadImpor } from "../domain/impor";
import { galatValidasi, KesalahanHttp } from "../domain/galat";
import { bacaPembukuan } from "../domain/pembukuan";
import {
  ambilTokenCookie,
  cookieHapus,
  cookieSesi,
  keluar,
  masuk,
  penggunaDariToken,
  wajibAdmin,
  wajibPengguna,
  type Pengguna,
} from "../domain/sesi";
import {
  bacaMekanik,
  bacaServis,
  bacaSistem,
  bacaStok,
  simpanMekanik,
  simpanServis,
  simpanSistem,
  simpanStok,
} from "../domain/snapshot";
import { buatTransaksi, daftarNota } from "../domain/transaksi";
import {
  SkemaBayar,
  SkemaImpor,
  SkemaMasuk,
  SkemaMekanik,
  SkemaServis,
  SkemaSistem,
  SkemaStok,
} from "../skema";

export interface PilihanRute {
  db: BasisData;
  lingkungan: Lingkungan;
}

function sekarang(): string {
  return new Date().toISOString();
}

function validasi<T>(skema: ZodType<T>, badan: unknown): T {
  try {
    return skema.parse(badan);
  } catch (galat) {
    if (galat instanceof ZodError) {
      throw galatValidasi("Data yang dikirim tidak sesuai.", {
        masalah: galat.issues.map((masalah) => ({
          jalur: masalah.path.join("."),
          pesan: masalah.message,
        })),
      });
    }
    throw galat;
  }
}

export async function ruteApi(
  app: FastifyInstance,
  pilihan: PilihanRute,
): Promise<void> {
  const { db, lingkungan } = pilihan;
  const produksi = lingkungan.nodeEnv === "production";

  const penggunaDari = async (
    permintaan: FastifyRequest,
  ): Promise<Pengguna | null> => {
    const token = ambilTokenCookie(permintaan.headers.cookie);
    if (!token) return null;
    return penggunaDariToken(db, token);
  };

  const sesiWajib = async (permintaan: FastifyRequest): Promise<Pengguna> =>
    wajibPengguna(await penggunaDari(permintaan));

  const sesiAdmin = async (permintaan: FastifyRequest): Promise<Pengguna> =>
    wajibAdmin(await penggunaDari(permintaan));

  const kirimCookie = (balasan: FastifyReply, cookie: string) => {
    balasan.header("Set-Cookie", cookie);
  };

  app.get("/api/kesehatan", async () => {
    await db.query("SELECT 1");
    return { ok: true, waktu: sekarang() };
  });

  // --- Autentikasi ---
  app.post("/api/auth/masuk", async (permintaan, balasan) => {
    const badan = validasi(SkemaMasuk, permintaan.body);
    const hasil = await masuk(db, {
      username: badan.username,
      sandi: badan.sandi,
      jam: lingkungan.sessionJam,
    });
    kirimCookie(
      balasan,
      cookieSesi(hasil.token, lingkungan.sessionJam, produksi),
    );
    return { pengguna: hasil.pengguna };
  });

  app.post("/api/auth/keluar", async (permintaan, balasan) => {
    const token = ambilTokenCookie(permintaan.headers.cookie);
    if (token) await keluar(db, token);
    kirimCookie(balasan, cookieHapus(produksi));
    return { ok: true };
  });

  app.get("/api/auth/me", async (permintaan) => ({
    pengguna: await penggunaDari(permintaan),
  }));

  // --- Stok barang ---
  app.get("/api/stok", async (permintaan) => {
    await sesiWajib(permintaan);
    return { versi: 1, disimpanPada: sekarang(), ...(await bacaStok(db)) };
  });

  app.put("/api/stok", async (permintaan) => {
    const pengguna = await sesiAdmin(permintaan);
    const badan = validasi(SkemaStok, permintaan.body);
    const isi = await simpanStok(
      db,
      {
        parts: badan.parts.map((part) => ({
          ...part,
          price: String(part.price),
        })),
      },
      pengguna.id,
    );
    return { versi: 1, disimpanPada: sekarang(), ...isi };
  });

  // --- Riwayat nota dan BAYAR ---
  app.get("/api/transaksi", async (permintaan) => {
    await sesiWajib(permintaan);
    return {
      versi: 1,
      disimpanPada: sekarang(),
      nota: await daftarNota(db),
    };
  });

  app.post("/api/transactions", async (permintaan) => {
    const pengguna = await sesiWajib(permintaan);
    const badan = validasi(SkemaBayar, permintaan.body);
    const kunciHeader = permintaan.headers["idempotency-key"];
    const kunci =
      typeof kunciHeader === "string" && kunciHeader.trim()
        ? kunciHeader.trim()
        : badan.idempotencyKey;
    if (kunci !== badan.idempotencyKey) {
      throw galatValidasi(
        "Header Idempotency-Key berbeda dengan badan permintaan.",
      );
    }

    const hasil = await buatTransaksi(db, {
      items: badan.items,
      mekanikId: badan.mekanikId ?? null,
      jasaServis: badan.jasaServis,
      tunai: badan.tunai,
      idempotencyKey: kunci,
      dibuatOleh: pengguna.id,
    });

    return {
      nota: hasil.nota,
      ulang: hasil.ulang,
      stok: hasil.stok,
      pembukuan: await bacaPembukuan(db),
    };
  });

  // --- Pembukuan (turunan nota, hanya baca) ---
  app.get("/api/pembukuan", async (permintaan) => {
    await sesiWajib(permintaan);
    return {
      versi: 1,
      disimpanPada: sekarang(),
      ...(await bacaPembukuan(db)),
    };
  });

  app.put("/api/pembukuan", async (permintaan) => {
    await sesiAdmin(permintaan);
    throw new KesalahanHttp(
      405,
      "HANYA_BACA",
      "Pembukuan dibentuk dari nota Kasir dan tidak bisa ditulis langsung.",
    );
  });

  // --- Mekanik dan absensi ---
  app.get("/api/mekanik", async (permintaan) => {
    await sesiWajib(permintaan);
    return { versi: 1, disimpanPada: sekarang(), ...(await bacaMekanik(db)) };
  });

  app.put("/api/mekanik", async (permintaan) => {
    await sesiAdmin(permintaan);
    const badan = validasi(SkemaMekanik, permintaan.body);
    const isi = await simpanMekanik(db, badan);
    return { versi: 1, disimpanPada: sekarang(), ...isi };
  });

  // --- Antrian servis ---
  app.get("/api/servis", async (permintaan) => {
    await sesiWajib(permintaan);
    return { versi: 1, disimpanPada: sekarang(), ...(await bacaServis(db)) };
  });

  app.put("/api/servis", async (permintaan) => {
    await sesiWajib(permintaan);
    const badan = validasi(SkemaServis, permintaan.body);
    const isi = await simpanServis(db, badan.antrian);
    return { versi: 1, disimpanPada: sekarang(), ...isi };
  });

  // --- Profil bengkel dan ukuran kertas ---
  app.get("/api/sistem", async (permintaan) => {
    await sesiWajib(permintaan);
    return { versi: 1, disimpanPada: sekarang(), ...(await bacaSistem(db)) };
  });

  app.put("/api/sistem", async (permintaan) => {
    await sesiAdmin(permintaan);
    const badan = validasi(SkemaSistem, permintaan.body);
    const isi = await simpanSistem(db, badan.pengaturan);
    return { versi: 1, disimpanPada: sekarang(), ...isi };
  });

  // --- Impor migrasi 9C (admin, sekali jalan) ---
  app.post("/api/migrasi/impor", async (permintaan) => {
    const pengguna = await sesiAdmin(permintaan);
    const badan = validasi(SkemaImpor, permintaan.body);
    const ringkasan = await imporSekali(
      db,
      badan as unknown as PayloadImpor,
      pengguna.id,
    );
    return { ringkasan };
  });

  app.setErrorHandler((galat, _permintaan, balasan) => {
    if (galat instanceof KesalahanHttp) {
      balasan.status(galat.status).send({
        kode: galat.kode,
        pesan: galat.message,
        detail: galat.detail,
      });
      return;
    }
    if (galat instanceof ZodError) {
      balasan.status(400).send({
        kode: "VALIDASI",
        pesan: "Data yang dikirim tidak sesuai.",
      });
      return;
    }
    const pesan = galat instanceof Error ? galat.message : "Galat tidak dikenal";
    if (!pesan.includes("sudah masuk")) {
      app.log.error(pesan);
    }
    balasan.status(500).send({ kode: "SERVER", pesan: "Terjadi galat di server." });
  });
}

