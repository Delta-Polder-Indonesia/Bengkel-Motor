/**
 * Kontrak repositori data bengkel.
 *
 * Satu kontrak dipakai dua implementasi:
 *
 * - `repositoriLokal.ts` membaca dan menulis localStorage seperti Tahap 1-8
 *   (bawaan, dipakai saat ini).
 * - `repositoriHttp.ts` memanggil API Tahap 9 lewat `klienApi`.
 *
 * Tahap 9A sengaja membatasi kontrak pada **potret data** (ambil dan simpan
 * satu simpanan utuh per domain), karena bentuk itulah yang sudah dimiliki
 * `*Storage.ts`. Operasi per kejadian, seperti `buatNota()` dengan kunci
 * idempoten dan `kirimKeKasir()`, ditambahkan pada 9D saat endpoint-nya ada,
 * supaya tidak ada aturan stok yang terduplikasi di dua tempat.
 *
 * Semua tipe bebas pajak: tidak ada pajak, PPN, atau diskon.
 */
import type { ArsipTransaksi } from "../arsip";
import type { KasMasuk } from "../kasirPembukuan";
import type { AbsensiShift, MekanikBengkel } from "../mekanik";
import type { SimpananMekanik } from "../mekanikStorage";
import type { NotaKasir } from "../notaKasir";
import type { SimpananTransaksi } from "../notaStorage";
import type { SimpananPembukuan } from "../pembukuanStorage";
import type { AntrianServis } from "../servis";
import type { SimpananServis } from "../servisStorage";
import type { PengaturanSistem } from "../sistem";
import type { SimpananSistem } from "../sistemStorage";
import type { SimpananStok } from "../stockStorage";

/** Sumber data aktif. `lokal` adalah bawaan dan perilaku Tahap 1-8. */
export type ModeData = "lokal" | "server";

/** Isi simpanan stok tanpa cap versi dan waktu, seperti fungsi tulis lokal. */
export type IsiStok = Omit<SimpananStok, "versi" | "disimpanPada">;

/** Pengenal domain; dipakai untuk pesan galat dan audit. */
export type NamaDomain =
  | "stok"
  | "transaksi"
  | "pembukuan"
  | "mekanik"
  | "servis"
  | "sistem";

/** Stok barang dan tampilan Beranda (pengganti `bengkel.stok-barang.v1`). */
export interface RepositoriStok {
  readonly domain: "stok";
  readonly dapatMenulis: boolean;
  ambil(): Promise<SimpananStok | null>;
  simpan(isi: IsiStok): Promise<void>;
}

/** Satu baris yang dikirim ke server saat BAYAR: hanya kode dan qty. */
export interface BarisBayarServer {
  part_code: string;
  qty: number;
}

/** Permintaan BAYAR. Harga dan nama ditentukan server dari master barang. */
export interface PermintaanBayarServer {
  items: BarisBayarServer[];
  mekanikId?: string | null;
  jasaServis: number;
  tunai: number;
  /** Satu kunci per percobaan bayar; pengulangan tidak memotong stok lagi. */
  kunciIdempoten: string;
}

/** Hasil BAYAR dari server: nota resmi, sisa stok, dan pembukuan terkini. */
export interface HasilBayarServer {
  nota: NotaKasir;
  ulang: boolean;
  stok: Record<string, number>;
  pembukuan: {
    kasMasuk: KasMasuk[];
    arsip: ArsipTransaksi[];
  };
}

/** Riwayat nota Kasir (pengganti `bengkel.transaksi.v1`). */
export interface RepositoriTransaksi {
  readonly domain: "transaksi";
  readonly dapatMenulis: boolean;
  ambil(): Promise<SimpananTransaksi | null>;
  simpan(nota: NotaKasir[]): Promise<void>;
  /**
   * Mencatat satu nota di server (mode server). Mode lokal melempar
   * `KesalahanRepositori` karena pembuatan nota lokal tetap ditangani
   * `App.tsx` seperti Tahap 4.
   */
  buatNota(masukan: PermintaanBayarServer): Promise<HasilBayarServer>;
}

/**
 * Kas masuk dan Arsip penjualan (pengganti `bengkel.pembukuan.v1`).
 *
 * Pada mode server data ini adalah turunan dari nota, sehingga hanya bisa
 * dibaca; `dapatMenulis` bernilai false dan `simpan()` menolak dengan kode
 * `HANYA_BACA`.
 */
export interface RepositoriPembukuan {
  readonly domain: "pembukuan";
  readonly dapatMenulis: boolean;
  ambil(): Promise<SimpananPembukuan | null>;
  simpan(isi: {
    kasMasuk: KasMasuk[];
    arsip: ArsipTransaksi[];
  }): Promise<void>;
}

/** Daftar mekanik dan absensi shift (pengganti `bengkel.mekanik.v1`). */
export interface RepositoriMekanik {
  readonly domain: "mekanik";
  readonly dapatMenulis: boolean;
  ambil(): Promise<SimpananMekanik | null>;
  simpan(isi: {
    mekanik: MekanikBengkel[];
    absensi: AbsensiShift[];
  }): Promise<void>;
}

/** Antrian servis (pengganti `bengkel.servis.v1`). */
export interface RepositoriServis {
  readonly domain: "servis";
  readonly dapatMenulis: boolean;
  ambil(): Promise<SimpananServis | null>;
  simpan(antrian: AntrianServis[]): Promise<void>;
}

/** Profil bengkel dan ukuran kertas nota (pengganti `bengkel.sistem.v1`). */
export interface RepositoriSistem {
  readonly domain: "sistem";
  readonly dapatMenulis: boolean;
  ambil(): Promise<SimpananSistem | null>;
  simpan(pengaturan: PengaturanSistem): Promise<void>;
}

/** Kumpulan repositori yang dipakai aplikasi. */
export interface RepositoriBengkel {
  readonly mode: ModeData;
  readonly stok: RepositoriStok;
  readonly transaksi: RepositoriTransaksi;
  readonly pembukuan: RepositoriPembukuan;
  readonly mekanik: RepositoriMekanik;
  readonly servis: RepositoriServis;
  readonly sistem: RepositoriSistem;
}

/** Galat repositori yang tidak berasal dari API, mis. penyimpanan diblokir. */
export class KesalahanRepositori extends Error {
  readonly domain: NamaDomain;
  readonly kode: "PENYIMPANAN_GAGAL" | "BELUM_DIDUKUNG";

  constructor(
    domain: NamaDomain,
    kode: "PENYIMPANAN_GAGAL" | "BELUM_DIDUKUNG",
    pesan: string,
  ) {
    super(pesan);
    this.name = "KesalahanRepositori";
    this.domain = domain;
    this.kode = kode;
  }
}
