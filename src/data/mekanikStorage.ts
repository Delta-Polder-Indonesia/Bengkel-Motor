/**
 * Penyimpanan modul Mekanik di memori browser.
 *
 * Kunci `bengkel.mekanik.v1` terpisah dari stok, riwayat nota, dan
 * Pembukuan, sehingga mengubah daftar mekanik tidak pernah menyentuh
 * transaksi yang sudah tercatat. Seluruh isi dibaca dengan validasi bentuk
 * agar data rusak atau versi lama tidak menjatuhkan panel.
 */
import {
  TARIF_BAWAAN,
  type AbsensiShift,
  type MekanikBengkel,
  type ShiftKerja,
  type StatusKehadiran,
  type TarifKomisi,
} from "./mekanik";

export const KUNCI_SIMPANAN_MEKANIK = "bengkel.mekanik.v1";

export interface SimpananMekanik {
  versi: 1;
  disimpanPada: string;
  mekanik: MekanikBengkel[];
  absensi: AbsensiShift[];
}

function keTeks(nilai: unknown): string {
  return typeof nilai === "string" ? nilai : "";
}

function keAngka(nilai: unknown): number {
  const angka = typeof nilai === "number" ? nilai : Number(nilai);
  return Number.isFinite(angka) && angka >= 0 ? angka : 0;
}

function bacaTarif(mentah: unknown): TarifKomisi {
  if (!mentah || typeof mentah !== "object") return { ...TARIF_BAWAAN };
  const data = mentah as Partial<TarifKomisi>;
  return {
    jenis: data.jenis === "nominal" ? "nominal" : "persen",
    nilai: keAngka(data.nilai),
  };
}

function bacaMekanik(mentah: unknown): MekanikBengkel | null {
  if (!mentah || typeof mentah !== "object") return null;
  const data = mentah as Partial<MekanikBengkel>;
  const id = keTeks(data.id);
  const nama = keTeks(data.nama).trim();
  if (!id || !nama) return null;
  return {
    id,
    nama,
    spesialisasi: keTeks(data.spesialisasi),
    telepon: keTeks(data.telepon),
    status: data.status === "Cuti" ? "Cuti" : "Aktif",
    tarif: bacaTarif(data.tarif),
  };
}

function bacaAbsensi(mentah: unknown): AbsensiShift | null {
  if (!mentah || typeof mentah !== "object") return null;
  const data = mentah as Partial<AbsensiShift>;
  const tanggal = keTeks(data.tanggal);
  const mekanikId = keTeks(data.mekanikId);
  if (!tanggal || !mekanikId) return null;
  const shift: ShiftKerja =
    data.shift === "Siang" || data.shift === "Malam" ? data.shift : "Pagi";
  const status: StatusKehadiran = data.status === "Izin" ? "Izin" : "Hadir";
  return {
    id: keTeks(data.id) || `${tanggal}#${mekanikId}`,
    tanggal,
    mekanikId,
    shift,
    status,
  };
}

/** Membaca simpanan; null bila kosong, rusak, atau localStorage diblokir. */
export function bacaSimpananMekanik(): SimpananMekanik | null {
  try {
    const mentah = window.localStorage.getItem(KUNCI_SIMPANAN_MEKANIK);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<SimpananMekanik>;
    if (!data || data.versi !== 1 || !Array.isArray(data.mekanik)) return null;
    return {
      versi: 1,
      disimpanPada: keTeks(data.disimpanPada),
      mekanik: data.mekanik
        .map((item) => bacaMekanik(item))
        .filter((item): item is MekanikBengkel => item !== null),
      absensi: Array.isArray(data.absensi)
        ? data.absensi
            .map((item) => bacaAbsensi(item))
            .filter((item): item is AbsensiShift => item !== null)
        : [],
    };
  } catch {
    return null;
  }
}

/** Menulis daftar mekanik dan absensi; null bila localStorage tidak tersedia. */
export function tulisSimpananMekanik(
  isi: Pick<SimpananMekanik, "mekanik" | "absensi">,
): SimpananMekanik | null {
  try {
    const data: SimpananMekanik = {
      versi: 1,
      disimpanPada: new Date().toISOString(),
      mekanik: isi.mekanik,
      absensi: isi.absensi,
    };
    window.localStorage.setItem(
      KUNCI_SIMPANAN_MEKANIK,
      JSON.stringify(data),
    );
    return data;
  } catch {
    return null;
  }
}

/** Menghapus simpanan mekanik (dipakai bila ingin kembali ke data contoh). */
export function hapusSimpananMekanik(): void {
  try {
    window.localStorage.removeItem(KUNCI_SIMPANAN_MEKANIK);
  } catch {
    // localStorage opsional; abaikan bila diblokir.
  }
}
