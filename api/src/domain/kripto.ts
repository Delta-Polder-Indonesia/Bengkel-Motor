/**
 * Kunci sandi dan token sesi.
 *
 * Sandi memakai argon2id (profil RFC 9106 hemat memori: t=2, m=19456 KiB, p=1)
 * dari `@noble/hashes`, yang berjalan tanpa modul native sehingga bisa
 * dipasang di lingkungan CI tanpa kompilasi. Token sesi adalah 32 byte acak;
 * yang disimpan di database hanya SHA-256-nya.
 */
import { argon2id } from "@noble/hashes/argon2.js";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const PARAMETER_ARGON = { t: 2, m: 19456, p: 1, dkLen: 32 } as const;
const PENANDA = "argon2id";

/** Membuat hash sandi dalam bentuk `argon2id$t=..,m=..,p=..$salt$hash`. */
export function hashSandi(sandi: string): string {
  const garam = randomBytes(16);
  const hasil = argon2id(
    new TextEncoder().encode(sandi),
    new Uint8Array(garam),
    PARAMETER_ARGON,
  );
  return [
    PENANDA,
    `t=${PARAMETER_ARGON.t},m=${PARAMETER_ARGON.m},p=${PARAMETER_ARGON.p}`,
    garam.toString("base64url"),
    Buffer.from(hasil).toString("base64url"),
  ].join("$");
}

/** Memeriksa sandi terhadap hash tersimpan; selalu memakai perbandingan waktu tetap. */
export function cocokSandi(sandi: string, tersimpan: string): boolean {
  const bagian = tersimpan.split("$");
  if (bagian.length !== 4 || bagian[0] !== PENANDA) return false;
  const parameter = new Map(
    bagian[1]
      .split(",")
      .map((pasangan) => pasangan.split("=") as [string, string]),
  );
  const t = Number(parameter.get("t"));
  const m = Number(parameter.get("m"));
  const p = Number(parameter.get("p"));
  if (!Number.isFinite(t) || !Number.isFinite(m) || !Number.isFinite(p)) {
    return false;
  }
  let garam: Buffer;
  let harapan: Buffer;
  try {
    garam = Buffer.from(bagian[2], "base64url");
    harapan = Buffer.from(bagian[3], "base64url");
  } catch {
    return false;
  }
  const hasil = argon2id(
    new TextEncoder().encode(sandi),
    new Uint8Array(garam),
    { t, m, p, dkLen: harapan.length },
  );
  const dihitung = Buffer.from(hasil);
  return (
    dihitung.length === harapan.length && timingSafeEqual(dihitung, harapan)
  );
}

/** Token sesi acak dalam bentuk base64url. */
export function buatTokenSesi(): string {
  return randomBytes(32).toString("base64url");
}

/** SHA-256 dari token; hanya nilai ini yang disimpan di database. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
