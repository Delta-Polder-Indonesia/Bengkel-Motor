/**
 * Repositori mode lokal: pembungkus `*Storage.ts` yang sudah dipakai
 * Tahap 1-8.
 *
 * Tidak ada aturan baru di sini. Setiap metode hanya memanggil fungsi baca
 * dan tulis yang sama dengan yang dipakai `App.tsx`, dibungkus `Promise` agar
 * bentuknya sama dengan repositori HTTP. Dengan begitu memindahkan satu
 * domain ke server pada 9D tidak mengubah pemanggilnya.
 */
import { bacaSimpananMekanik, tulisSimpananMekanik } from "../mekanikStorage";
import { bacaSimpananTransaksi, tulisSimpananTransaksi } from "../notaStorage";
import {
  bacaSimpananPembukuan,
  tulisSimpananPembukuan,
} from "../pembukuanStorage";
import { bacaSimpananServis, tulisSimpananServis } from "../servisStorage";
import { bacaSimpananSistem, tulisSimpananSistem } from "../sistemStorage";
import { bacaSimpananStok, tulisSimpananStok } from "../stockStorage";
import {
  KesalahanRepositori,
  type RepositoriBengkel,
  type RepositoriMekanik,
  type RepositoriPembukuan,
  type RepositoriServis,
  type RepositoriSistem,
  type RepositoriStok,
  type RepositoriTransaksi,
} from "./tipeRepositori";

const pesanGagal = (domain: string) =>
  `Penyimpanan ${domain} di browser sedang tidak tersedia.`;

export function buatRepositoriStokLokal(): RepositoriStok {
  return {
    domain: "stok",
    dapatMenulis: true,
    ambil: async () => bacaSimpananStok(),
    simpan: async (isi) => {
      if (!tulisSimpananStok(isi)) {
        throw new KesalahanRepositori(
          "stok",
          "PENYIMPANAN_GAGAL",
          pesanGagal("stok barang"),
        );
      }
    },
  };
}

export function buatRepositoriTransaksiLokal(): RepositoriTransaksi {
  return {
    domain: "transaksi",
    dapatMenulis: true,
    ambil: async () => bacaSimpananTransaksi(),
    simpan: async (nota) => {
      if (!tulisSimpananTransaksi(nota)) {
        throw new KesalahanRepositori(
          "transaksi",
          "PENYIMPANAN_GAGAL",
          pesanGagal("riwayat nota"),
        );
      }
    },
    // Mode lokal tetap memakai `buatNota()` di `src/data/notaKasir.ts` lewat
    // `App.tsx`, karena nomor nota dan potongan stok dihitung di sana.
    buatNota: async () => {
      throw new KesalahanRepositori(
        "transaksi",
        "BELUM_DIDUKUNG",
        "Pembuatan nota mode lokal ditangani App, bukan repositori.",
      );
    },
  };
}

/**
 * Pembukuan mode lokal masih bisa ditulis karena kas masuk dan arsip berasal
 * dari nota Kasir di browser yang sama. Pada mode server data ini turunan,
 * sehingga penulisan ditutup.
 */
export function buatRepositoriPembukuanLokal(): RepositoriPembukuan {
  return {
    domain: "pembukuan",
    dapatMenulis: true,
    ambil: async () => bacaSimpananPembukuan(),
    simpan: async (isi) => {
      if (!tulisSimpananPembukuan(isi)) {
        throw new KesalahanRepositori(
          "pembukuan",
          "PENYIMPANAN_GAGAL",
          pesanGagal("pembukuan"),
        );
      }
    },
  };
}

export function buatRepositoriMekanikLokal(): RepositoriMekanik {
  return {
    domain: "mekanik",
    dapatMenulis: true,
    ambil: async () => bacaSimpananMekanik(),
    simpan: async (isi) => {
      if (!tulisSimpananMekanik(isi)) {
        throw new KesalahanRepositori(
          "mekanik",
          "PENYIMPANAN_GAGAL",
          pesanGagal("mekanik"),
        );
      }
    },
  };
}

export function buatRepositoriServisLokal(): RepositoriServis {
  return {
    domain: "servis",
    dapatMenulis: true,
    ambil: async () => bacaSimpananServis(),
    simpan: async (antrian) => {
      if (!tulisSimpananServis(antrian)) {
        throw new KesalahanRepositori(
          "servis",
          "PENYIMPANAN_GAGAL",
          pesanGagal("antrian servis"),
        );
      }
    },
  };
}

export function buatRepositoriSistemLokal(): RepositoriSistem {
  return {
    domain: "sistem",
    dapatMenulis: true,
    ambil: async () => bacaSimpananSistem(),
    simpan: async (pengaturan) => {
      if (!tulisSimpananSistem(pengaturan)) {
        throw new KesalahanRepositori(
          "sistem",
          "PENYIMPANAN_GAGAL",
          pesanGagal("pengaturan sistem"),
        );
      }
    },
  };
}

/** Repositori lengkap untuk mode lokal (bawaan). */
export function buatRepositoriLokal(): RepositoriBengkel {
  return {
    mode: "lokal",
    stok: buatRepositoriStokLokal(),
    transaksi: buatRepositoriTransaksiLokal(),
    pembukuan: buatRepositoriPembukuanLokal(),
    mekanik: buatRepositoriMekanikLokal(),
    servis: buatRepositoriServisLokal(),
    sistem: buatRepositoriSistemLokal(),
  };
}
