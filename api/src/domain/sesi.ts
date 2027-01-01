/**
 * Autentikasi sesi.
 *
 * Sesi disimpan di database; browser hanya menerima cookie `httpOnly` berisi
 * token acak. Yang tersimpan di tabel adalah hash SHA-256 token, sehingga
 * bocornya isi tabel tidak langsung memberi sesi aktif.
 */
import { randomUUID } from "node:crypto";
import type { Db } from "../db/jenis";
import { galatAkses, galatSesi } from "./galat";
import { buatTokenSesi, cocokSandi, hashToken } from "./kripto";

export type PeranPengguna = "admin" | "kasir";

export interface Pengguna {
  id: string;
  username: string;
  nama: string;
  peran: PeranPengguna;
}

interface BarisPengguna {
  id: string;
  username: string;
  nama: string;
  peran: string;
  password_hash: string;
  aktif: boolean;
}

export const NAMA_COOKIE_SESI = "sesi_bengkel";

export interface HasilMasuk {
  token: string;
  pengguna: Pengguna;
  kedaluwarsaPada: Date;
}

/** Memeriksa username dan sandi, lalu membuat sesi baru. */
export async function masuk(
  db: Db,
  masukan: { username: string; sandi: string; jam: number },
): Promise<HasilMasuk> {
  const baris = await db.query<BarisPengguna>(
    `SELECT id, username, nama, peran, password_hash, aktif
       FROM users WHERE lower(username) = lower($1)`,
    [masukan.username],
  );
  const pengguna = baris[0];
  if (!pengguna || !pengguna.aktif || !cocokSandi(masukan.sandi, pengguna.password_hash)) {
    throw galatSesi("Nama pengguna atau sandi tidak cocok.");
  }

  const token = buatTokenSesi();
  const kedaluwarsaPada = new Date(Date.now() + masukan.jam * 3600 * 1000);
  await db.query(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [randomUUID(), pengguna.id, hashToken(token), kedaluwarsaPada],
  );

  return {
    token,
    kedaluwarsaPada,
    pengguna: {
      id: pengguna.id,
      username: pengguna.username,
      nama: pengguna.nama,
      peran: pengguna.peran === "admin" ? "admin" : "kasir",
    },
  };
}

/** Menghapus sesi berdasarkan token mentah. */
export async function keluar(db: Db, token: string): Promise<void> {
  await db.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
}

/** Pengguna pemilik token yang masih berlaku; null bila tidak ada. */
export async function penggunaDariToken(
  db: Db,
  token: string,
): Promise<Pengguna | null> {
  const baris = await db.query<
    Pengguna & { expires_at: Date | string }
  >(
    `SELECT u.id, u.username, u.nama, u.peran, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND u.aktif = true`,
    [hashToken(token)],
  );
  const hasil = baris[0];
  if (!hasil) return null;
  const kedaluwarsa = new Date(hasil.expires_at).getTime();
  if (!Number.isFinite(kedaluwarsa) || kedaluwarsa <= Date.now()) return null;
  return {
    id: hasil.id,
    username: hasil.username,
    nama: hasil.nama,
    peran: hasil.peran === "admin" ? "admin" : "kasir",
  };
}

/** Membaca token sesi dari header `Cookie`. */
export function ambilTokenCookie(header: string | undefined): string | null {
  if (!header) return null;
  for (const bagian of header.split(";")) {
    const [nama, ...sisa] = bagian.trim().split("=");
    if (nama === NAMA_COOKIE_SESI) {
      const nilai = sisa.join("=").trim();
      return nilai || null;
    }
  }
  return null;
}

/** Nilai `Set-Cookie` saat berhasil masuk. */
export function cookieSesi(
  token: string,
  jam: number,
  produksi: boolean,
): string {
  const bagian = [
    `${NAMA_COOKIE_SESI}=${token}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${Math.floor(jam * 3600)}`,
  ];
  if (produksi) bagian.push("Secure");
  return bagian.join("; ");
}

/** Nilai `Set-Cookie` saat keluar. */
export function cookieHapus(produksi: boolean): string {
  const bagian = [
    `${NAMA_COOKIE_SESI}=`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    "Max-Age=0",
  ];
  if (produksi) bagian.push("Secure");
  return bagian.join("; ");
}

/** Penjaga rute: sesi wajib ada. */
export function wajibPengguna(pengguna: Pengguna | null): Pengguna {
  if (!pengguna) throw galatSesi();
  return pengguna;
}

/** Penjaga rute: hanya admin. */
export function wajibAdmin(pengguna: Pengguna | null): Pengguna {
  const aktif = wajibPengguna(pengguna);
  if (aktif.peran !== "admin") {
    throw galatAkses("Hanya admin yang boleh melakukan aksi ini.");
  }
  return aktif;
}
