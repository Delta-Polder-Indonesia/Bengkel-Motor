/**
 * Penyimpanan catatan Pembukuan dan Arsip penjualan yang berasal dari Kasir.
 *
 * Kunci `bengkel.pembukuan.v1` sengaja terpisah dari simpanan stok
 * (`bengkel.stok-barang.v1`) dan riwayat nota (`bengkel.transaksi.v1`),
 * sehingga menulis kas masuk tidak pernah menimpa dua simpanan lainnya.
 * Data contoh Pembukuan/Arsip tidak ikut disimpan: hanya baris hasil
 * transaksi kasir yang ditulis ke sini.
 */
import type { ArsipTransaksi } from "./arsip";
import type { KasMasuk } from "./kasirPembukuan";

export const KUNCI_SIMPANAN_PEMBUKUAN = "bengkel.pembukuan.v1";

export interface SimpananPembukuan {
  versi: 1;
  disimpanPada: string;
  kasMasuk: KasMasuk[];
  arsip: ArsipTransaksi[];
}

function keTeks(nilai: unknown): string {
  return typeof nilai === "string" ? nilai : "";
}

function keAngka(nilai: unknown): number {
  const angka = typeof nilai === "number" ? nilai : Number(nilai);
  return Number.isFinite(angka) ? angka : 0;
}

function bacaKasMasuk(mentah: unknown): KasMasuk | null {
  if (!mentah || typeof mentah !== "object") return null;
  const data = mentah as Partial<KasMasuk>;
  const id = keTeks(data.id);
  const nomorNota = keTeks(data.nomorNota);
  if (!id || !nomorNota) return null;
  return {
    id,
    nomorNota,
    kategori: data.kategori === "Jasa Servis" ? "Jasa Servis" : "Sparepart",
    tanggal: keTeks(data.tanggal),
    jam: keTeks(data.jam),
    waktu: keTeks(data.waktu),
    keterangan: keTeks(data.keterangan),
    mekanik: keTeks(data.mekanik),
    nominal: keAngka(data.nominal),
  };
}

function bacaArsip(mentah: unknown): ArsipTransaksi | null {
  if (!mentah || typeof mentah !== "object") return null;
  const data = mentah as Partial<ArsipTransaksi>;
  const id = keTeks(data.id);
  if (!id) return null;
  const kategori = keTeks(data.category);
  return {
    id,
    date: keTeks(data.date),
    time: keTeks(data.time),
    motor: keTeks(data.motor) || "-",
    category:
      kategori === "Servis" || kategori === "Oli" || kategori === "Ban"
        ? kategori
        : "Sparepart",
    item: keTeks(data.item),
    qty: keAngka(data.qty),
    mechanic: keTeks(data.mechanic),
    total: keAngka(data.total),
  };
}

/** Membaca simpanan; null bila kosong, rusak, atau localStorage diblokir. */
export function bacaSimpananPembukuan(): SimpananPembukuan | null {
  try {
    const mentah = window.localStorage.getItem(KUNCI_SIMPANAN_PEMBUKUAN);
    if (!mentah) return null;
    const data = JSON.parse(mentah) as Partial<SimpananPembukuan>;
    if (!data || data.versi !== 1) return null;
    return {
      versi: 1,
      disimpanPada: keTeks(data.disimpanPada),
      kasMasuk: Array.isArray(data.kasMasuk)
        ? data.kasMasuk
            .map((baris) => bacaKasMasuk(baris))
            .filter((baris): baris is KasMasuk => baris !== null)
        : [],
      arsip: Array.isArray(data.arsip)
        ? data.arsip
            .map((baris) => bacaArsip(baris))
            .filter((baris): baris is ArsipTransaksi => baris !== null)
        : [],
    };
  } catch {
    return null;
  }
}

/** Menulis seluruh catatan kasir; null bila localStorage tidak tersedia. */
export function tulisSimpananPembukuan(
  isi: Pick<SimpananPembukuan, "kasMasuk" | "arsip">,
): SimpananPembukuan | null {
  try {
    const data: SimpananPembukuan = {
      versi: 1,
      disimpanPada: new Date().toISOString(),
      kasMasuk: isi.kasMasuk,
      arsip: isi.arsip,
    };
    window.localStorage.setItem(
      KUNCI_SIMPANAN_PEMBUKUAN,
      JSON.stringify(data),
    );
    return data;
  } catch {
    return null;
  }
}

/** Menghapus catatan kasir pada Pembukuan dan Arsip. */
export function hapusSimpananPembukuan(): void {
  try {
    window.localStorage.removeItem(KUNCI_SIMPANAN_PEMBUKUAN);
  } catch {
    // localStorage opsional; abaikan bila diblokir.
  }
}
