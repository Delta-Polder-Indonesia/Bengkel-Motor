/**
 * Repositori mode server: memanggil API Tahap 9.
 *
 * Bentuk balasan API sama dengan simpanan localStorage Tahap 1-8
 * (`versi`, `disimpanPada`, dan isinya), sehingga pemanggil tidak perlu
 * bercabang. Endpoint yang dipakai:
 *
 * - `GET/PUT /api/stok`, `/api/mekanik`, `/api/servis`, `/api/sistem`.
 * - `GET /api/transaksi` untuk riwayat, `POST /api/transactions` untuk BAYAR
 *   (dengan `Idempotency-Key`).
 * - `GET /api/pembukuan` saja; kas masuk dan arsip adalah turunan nota.
 *
 * Penulisan lokal tidak dilakukan sama sekali pada mode ini; `penulisan.ts`
 * memilih repositori sesuai `VITE_MODE_DATA`.
 */
import type { ArsipTransaksi } from "../arsip";
import type { KasMasuk } from "../kasirPembukuan";
import type { AbsensiShift, MekanikBengkel } from "../mekanik";
import type { NotaKasir } from "../notaKasir";
import type { AntrianServis } from "../servis";
import type { PengaturanSistem } from "../sistem";
import { buatKlienApi, KesalahanApi, type KlienApi } from "../api";
import {
  type HasilBayarServer,
  type PermintaanBayarServer,
  type RepositoriBengkel,
  type RepositoriMekanik,
  type RepositoriPembukuan,
  type RepositoriServis,
  type RepositoriSistem,
  type RepositoriStok,
  type RepositoriTransaksi,
} from "./tipeRepositori";

const jalur = (domain: string) => `/${domain}`;

function tolakTulis(alasan: string): never {
  throw new KesalahanApi(405, "HANYA_BACA", alasan);
}

export function buatRepositoriStokHttp(klien: KlienApi): RepositoriStok {
  return {
    domain: "stok",
    dapatMenulis: true,
    ambil: () => klien.ambil(jalur("stok")),
    simpan: async (isi) => {
      await klien.simpan(jalur("stok"), { parts: isi.parts });
    },
  };
}

export function buatRepositoriTransaksiHttp(
  klien: KlienApi,
): RepositoriTransaksi {
  return {
    domain: "transaksi",
    dapatMenulis: true,
    ambil: () => klien.ambil(jalur("transaksi")),
    // Daftar nota tidak ditulis borongan lagi; setiap nota dibuat lewat
    // `buatNota` agar server yang menentukan nomor, harga, dan potongan stok.
    simpan: async (nota: NotaKasir[]) => {
      void nota;
      tolakTulis(
        "Riwayat nota di mode server ditulis per nota lewat POST /api/transactions.",
      );
    },
    buatNota: async (masukan: PermintaanBayarServer) => {
      const hasil = await klien.minta<{
        nota: NotaKasir;
        ulang: boolean;
        stok: Record<string, number>;
        pembukuan: { kasMasuk: KasMasuk[]; arsip: ArsipTransaksi[] };
      }>({
        metode: "POST",
        jalur: "/transactions",
        kunciIdempoten: masukan.kunciIdempoten,
        badan: {
          items: masukan.items,
          mekanikId: masukan.mekanikId ?? null,
          jasaServis: masukan.jasaServis,
          tunai: masukan.tunai,
          idempotencyKey: masukan.kunciIdempoten,
        },
      });
      return {
        nota: hasil.nota,
        ulang: hasil.ulang,
        stok: hasil.stok ?? {},
        pembukuan: {
          kasMasuk: hasil.pembukuan?.kasMasuk ?? [],
          arsip: hasil.pembukuan?.arsip ?? [],
        },
      } satisfies HasilBayarServer;
    },
  };
}

export function buatRepositoriPembukuanHttp(
  klien: KlienApi,
): RepositoriPembukuan {
  return {
    domain: "pembukuan",
    dapatMenulis: false,
    ambil: () => klien.ambil(jalur("pembukuan")),
    simpan: async (isi: { kasMasuk: KasMasuk[]; arsip: ArsipTransaksi[] }) => {
      void isi;
      tolakTulis(
        "Pembukuan pada mode server dibentuk dari nota Kasir dan hanya bisa dibaca.",
      );
    },
  };
}

export function buatRepositoriMekanikHttp(klien: KlienApi): RepositoriMekanik {
  return {
    domain: "mekanik",
    dapatMenulis: true,
    ambil: () => klien.ambil(jalur("mekanik")),
    simpan: async (isi: {
      mekanik: MekanikBengkel[];
      absensi: AbsensiShift[];
    }) => {
      await klien.simpan(jalur("mekanik"), isi);
    },
  };
}

export function buatRepositoriServisHttp(klien: KlienApi): RepositoriServis {
  return {
    domain: "servis",
    dapatMenulis: true,
    ambil: () => klien.ambil(jalur("servis")),
    simpan: async (antrian: AntrianServis[]) => {
      await klien.simpan(jalur("servis"), { antrian });
    },
  };
}

export function buatRepositoriSistemHttp(klien: KlienApi): RepositoriSistem {
  return {
    domain: "sistem",
    dapatMenulis: true,
    ambil: () => klien.ambil(jalur("sistem")),
    simpan: async (pengaturan: PengaturanSistem) => {
      await klien.simpan(jalur("sistem"), { pengaturan });
    },
  };
}

/** Repositori lengkap untuk mode server. */
export function buatRepositoriHttp(
  klien: KlienApi = buatKlienApi(),
): RepositoriBengkel {
  return {
    mode: "server",
    stok: buatRepositoriStokHttp(klien),
    transaksi: buatRepositoriTransaksiHttp(klien),
    pembukuan: buatRepositoriPembukuanHttp(klien),
    mekanik: buatRepositoriMekanikHttp(klien),
    servis: buatRepositoriServisHttp(klien),
    sistem: buatRepositoriSistemHttp(klien),
  };
}
