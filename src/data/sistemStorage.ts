/**
 * Penyimpanan profil bengkel dan ukuran kertas nota.
 *
 * Kunci `bengkel.sistem.v1` terpisah dari stok, nota, Pembukuan, mekanik,
 * dan servis, sehingga mengubah profil tidak menyentuh data transaksi.
 */
import {
  PENGATURAN_AWAL,
  type PengaturanSistem,
  type ProfilBengkel,
  type UkuranKertas,
} from "./sistem";

export const KUNCI_SIMPANAN_SISTEM = "bengkel.sistem.v1";

export interface SimpananSistem {
  versi: 1;
  disimpanPada: string;
  pengaturan: PengaturanSistem;
}

function keTeks(nilai: unknown): string {
  return typeof nilai === "string" ? nilai : "";
}

function bacaProfil(mentah: unknown): ProfilBengkel {
  if (!mentah || typeof mentah !== "object") return { ...PENGATURAN_AWAL.profil };
  const data = mentah as Partial<ProfilBengkel>;
  const nama = keTeks(data.nama).trim();
  return {
    nama: nama || PENGATURAN_AWAL.profil.nama,
    alamat: keTeks(data.alamat),
    kontak: keTeks(data.kontak),
  };
}

function bacaUkuran(nilai: unknown): UkuranKertas {
  return nilai === "58mm" ? "58mm" : "80mm";
}

/** Membaca simpanan; null bila kosong, rusak, atau localStorage diblokir. */
export function bacaSimpananSistem(): SimpananSistem | null {
  try {
    const mentah = window.localStorage.getItem(KUNCI_SIMPANAN_SISTEM);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<SimpananSistem>;
    if (!data || data.versi !== 1 || !data.pengaturan) return null;
    return {
      versi: 1,
      disimpanPada: keTeks(data.disimpanPada),
      pengaturan: {
        profil: bacaProfil(data.pengaturan.profil),
        ukuranKertas: bacaUkuran(data.pengaturan.ukuranKertas),
      },
    };
  } catch {
    return null;
  }
}

/** Menulis pengaturan; null bila localStorage tidak tersedia. */
export function tulisSimpananSistem(
  pengaturan: PengaturanSistem,
): SimpananSistem | null {
  try {
    const data: SimpananSistem = {
      versi: 1,
      disimpanPada: new Date().toISOString(),
      pengaturan,
    };
    window.localStorage.setItem(KUNCI_SIMPANAN_SISTEM, JSON.stringify(data));
    return data;
  } catch {
    return null;
  }
}

/** Menghapus pengaturan (dipakai reset data demo). */
export function hapusSimpananSistem(): void {
  try {
    window.localStorage.removeItem(KUNCI_SIMPANAN_SISTEM);
  } catch {
    // localStorage opsional; abaikan bila diblokir.
  }
}
