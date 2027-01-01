/**
 * Lapisan penulisan data yang dipakai `App.tsx`.
 *
 * Satu tempat memilih tujuan tulis:
 * - `VITE_MODE_DATA=lokal` (bawaan): localStorage lewat `repositoriLokal`,
 *   perilakunya sama dengan Tahap 1-8.
 * - `VITE_MODE_DATA=server`: API lewat `repositoriHttp`; localStorage tidak
 *   ditulis lagi.
 *
 * Semua kegagalan dikembalikan sebagai `{ ok: false, pesan }`, tidak lagi
 * diabaikan seperti `tulisSimpanan*()` yang mengembalikan null. Dengan begitu
 * aplikasi bisa menampilkan satu peringatan di layar.
 */
import { kesalahanApi, type PenggunaApi } from "./api";
import type { ArsipTransaksi } from "./arsip";
import { hapusSimpananMekanik } from "./mekanikStorage";
import { hapusSimpananTransaksi } from "./notaStorage";
import { hapusSimpananPembukuan } from "./pembukuanStorage";
import { hapusSimpananServis } from "./servisStorage";
import { hapusSimpananSistem } from "./sistemStorage";
import { hapusSimpananStok } from "./stockStorage";
import type { KasMasuk } from "./kasirPembukuan";
import type { AbsensiShift, MekanikBengkel } from "./mekanik";
import type { NotaKasir } from "./notaKasir";
import type { AntrianServis } from "./servis";
import type { PengaturanSistem } from "./sistem";
import {
  KesalahanRepositori,
  modeDataAktif,
  repositoriAktif,
  type HasilBayarServer,
  type IsiStok,
  type ModeData,
  type PermintaanBayarServer,
} from "./repositori";

/** Mode data yang dipakai build ini. */
export const MODE_DATA_AKTIF: ModeData = modeDataAktif();

export interface HasilPenulisan {
  ok: boolean;
  pesan: string;
}

/**
 * Menghapus sisa simpanan lokal (`bengkel.*.v1`) setelah data server berhasil
 * dimuat. Ini langkah 9F: paritas dianggap terbukti ketika seluruh domain
 * server sudah terbaca, sehingga data lokal yang lama tidak boleh lagi menjadi
 * sumber tampilan maupun menimpa data baru.
 */
export function bersihkanSimpananLokal(): void {
  hapusSimpananStok();
  hapusSimpananTransaksi();
  hapusSimpananPembukuan();
  hapusSimpananMekanik();
  hapusSimpananServis();
  hapusSimpananSistem();
}

const gagal = (pesan: string): HasilPenulisan => ({ ok: false, pesan });
const sukses: HasilPenulisan = { ok: true, pesan: "" };

/** Pesan siap tampil dari galat API, repositori, atau galat tak dikenal. */
export function pesanGalat(galat: unknown): string {
  if (kesalahanApi(galat)) return galat.message;
  if (galat instanceof KesalahanRepositori) return galat.message;
  if (galat instanceof Error && galat.message) return galat.message;
  return "Data gagal disimpan. Coba lagi.";
}

async function jalankan(
  kerja: () => Promise<unknown>,
): Promise<HasilPenulisan> {
  try {
    await kerja();
    return sukses;
  } catch (galat) {
    return gagal(pesanGalat(galat));
  }
}

/** Data hasil muat awal dari server. */
export interface SnapshotServer {
  parts: IsiStok | null;
  transaksi: NotaKasir[] | null;
  pembukuan: { kasMasuk: KasMasuk[]; arsip: ArsipTransaksi[] } | null;
  mekanik: { mekanik: MekanikBengkel[]; absensi: AbsensiShift[] } | null;
  servis: AntrianServis[] | null;
  sistem: PengaturanSistem | null;
  pesan: string;
}

const kosong = (pesan: string): SnapshotServer => ({
  parts: null,
  transaksi: null,
  pembukuan: null,
  mekanik: null,
  servis: null,
  sistem: null,
  pesan,
});

/**
 * Memuat keenam domain dari API. Dipakai sekali saat aplikasi dibuka pada
 * mode server; mode lokal tidak memanggil ini sama sekali.
 */
export async function muatSnapshotServer(): Promise<SnapshotServer> {
  if (MODE_DATA_AKTIF !== "server") {
    return kosong("Mode data lokal: tidak ada permintaan ke server.");
  }
  const repo = repositoriAktif();
  try {
    const [stok, transaksi, pembukuan, mekanik, servis, sistem] =
      await Promise.all([
        repo.stok.ambil(),
        repo.transaksi.ambil(),
        repo.pembukuan.ambil(),
        repo.mekanik.ambil(),
        repo.servis.ambil(),
        repo.sistem.ambil(),
      ]);
    // Data server sudah lengkap: sisa kunci lokal dibersihkan (9F).
    bersihkanSimpananLokal();
    return {
      parts: stok,
      transaksi: transaksi?.nota ?? [],
      pembukuan: pembukuan
        ? { kasMasuk: pembukuan.kasMasuk, arsip: pembukuan.arsip }
        : null,
      mekanik: mekanik
        ? { mekanik: mekanik.mekanik, absensi: mekanik.absensi }
        : null,
      servis: servis?.antrian ?? [],
      sistem: sistem?.pengaturan ?? null,
      pesan: "",
    };
  } catch (galat) {
    return kosong(pesanGalat(galat));
  }
}

/** Penulisan per domain; tujuan ditentukan `MODE_DATA_AKTIF`. */
export const penulisan = {
  simpanStok: (isi: IsiStok) =>
    jalankan(() => repositoriAktif().stok.simpan(isi)),

  /**
   * Mode lokal menyimpan seluruh daftar nota. Mode server tidak menulis
   * borongan: gunakan `buatNota()` sehingga server menentukan nomor, harga,
   * dan potongan stok.
   */
  simpanTransaksi: (nota: NotaKasir[]) =>
    MODE_DATA_AKTIF === "server"
      ? Promise.resolve(sukses)
      : jalankan(() => repositoriAktif().transaksi.simpan(nota)),

  /**
   * Mode lokal menulis kas masuk dan arsip seperti Tahap 5. Mode server tidak
   * menulis apa pun karena keduanya turunan nota di database.
   */
  simpanPembukuan: (isi: { kasMasuk: KasMasuk[]; arsip: ArsipTransaksi[] }) =>
    MODE_DATA_AKTIF === "server"
      ? Promise.resolve(sukses)
      : jalankan(() => repositoriAktif().pembukuan.simpan(isi)),

  simpanMekanik: (isi: { mekanik: MekanikBengkel[]; absensi: AbsensiShift[] }) =>
    jalankan(() => repositoriAktif().mekanik.simpan(isi)),

  simpanServis: (antrian: AntrianServis[]) =>
    jalankan(() => repositoriAktif().servis.simpan(antrian)),

  simpanSistem: (pengaturan: PengaturanSistem) =>
    jalankan(() => repositoriAktif().sistem.simpan(pengaturan)),

  /** BAYAR mode server. Mengembalikan null bila server menolak. */
  buatNota: async (
    masukan: PermintaanBayarServer,
  ): Promise<{ hasil: HasilBayarServer | null; pesan: string }> => {
    if (MODE_DATA_AKTIF !== "server") {
      return {
        hasil: null,
        pesan: "Pembuatan nota server hanya untuk mode data server.",
      };
    }
    try {
      const hasil = await repositoriAktif().transaksi.buatNota(masukan);
      return { hasil, pesan: "" };
    } catch (galat) {
      return { hasil: null, pesan: pesanGalat(galat) };
    }
  },
};

/** Menandai perlu masuk (dipakai layar masuk mode server). */
export type { PenggunaApi };
