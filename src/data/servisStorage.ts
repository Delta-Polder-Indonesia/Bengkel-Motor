/**
 * Penyimpanan modul Servis di memori browser.
 *
 * Kunci `bengkel.servis.v1` terpisah dari mekanik, stok, riwayat nota, dan
 * Pembukuan, sehingga menyimpan antrian tidak pernah menimpa data transaksi.
 * Pembacaan memakai validasi bentuk agar data rusak atau versi lama tidak
 * menjatuhkan panel.
 */
import {
  STATUS_SERVIS,
  type AntrianServis,
  type StatusServis,
} from "./servis";

export const KUNCI_SIMPANAN_SERVIS = "bengkel.servis.v1";

export interface SimpananServis {
  versi: 1;
  disimpanPada: string;
  antrian: AntrianServis[];
}

function keTeks(nilai: unknown): string {
  return typeof nilai === "string" ? nilai : "";
}

function keAngka(nilai: unknown): number {
  const angka = typeof nilai === "number" ? nilai : Number(nilai);
  return Number.isFinite(angka) && angka >= 0 ? angka : 0;
}

function bacaStatus(nilai: unknown): StatusServis {
  return STATUS_SERVIS.includes(nilai as StatusServis)
    ? (nilai as StatusServis)
    : "Menunggu";
}

function bacaAntrian(mentah: unknown): AntrianServis | null {
  if (!mentah || typeof mentah !== "object") return null;
  const data = mentah as Partial<AntrianServis>;
  const id = keTeks(data.id);
  const nopol = keTeks(data.nopol).trim();
  if (!id || !nopol) return null;
  const dikirim = keTeks(data.dikirimPada);
  const selesai = keTeks(data.selesaiPada);
  return {
    id,
    nopol,
    motor: keTeks(data.motor),
    keluhan: keTeks(data.keluhan),
    mekanik: keTeks(data.mekanik),
    estimasi: keAngka(data.estimasi),
    status: bacaStatus(data.status),
    dibuatPada: keTeks(data.dibuatPada),
    ...(dikirim ? { dikirimPada: dikirim } : {}),
    ...(selesai ? { selesaiPada: selesai } : {}),
  };
}

/** Membaca simpanan; null bila kosong, rusak, atau localStorage diblokir. */
export function bacaSimpananServis(): SimpananServis | null {
  try {
    const mentah = window.localStorage.getItem(KUNCI_SIMPANAN_SERVIS);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<SimpananServis>;
    if (!data || data.versi !== 1 || !Array.isArray(data.antrian)) return null;
    return {
      versi: 1,
      disimpanPada: keTeks(data.disimpanPada),
      antrian: data.antrian
        .map((item) => bacaAntrian(item))
        .filter((item): item is AntrianServis => item !== null),
    };
  } catch {
    return null;
  }
}

/** Menulis seluruh antrian; null bila localStorage tidak tersedia. */
export function tulisSimpananServis(
  antrian: AntrianServis[],
): SimpananServis | null {
  try {
    const data: SimpananServis = {
      versi: 1,
      disimpanPada: new Date().toISOString(),
      antrian,
    };
    window.localStorage.setItem(KUNCI_SIMPANAN_SERVIS, JSON.stringify(data));
    return data;
  } catch {
    return null;
  }
}

/** Menghapus simpanan antrian servis. */
export function hapusSimpananServis(): void {
  try {
    window.localStorage.removeItem(KUNCI_SIMPANAN_SERVIS);
  } catch {
    // localStorage opsional; abaikan bila diblokir.
  }
}
