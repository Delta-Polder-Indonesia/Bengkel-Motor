/**
 * Klien sesi untuk mode server.
 *
 * Semua lewat `klienApi`, jadi cookie `httpOnly` ikut terkirim dan galat
 * diterjemahkan menjadi `KesalahanApi` berkode.
 */
import { buatKlienApi, type KlienApi } from "./klienApi";
import type { PenggunaApi, StatusSesiApi } from "./tipeRespons";

export interface KlienSesi {
  sesiSekarang(): Promise<PenggunaApi | null>;
  masuk(username: string, sandi: string): Promise<PenggunaApi>;
  keluar(): Promise<void>;
}

export function buatKlienSesi(klien: KlienApi = buatKlienApi()): KlienSesi {
  return {
    sesiSekarang: async () => {
      const hasil = await klien.ambil<StatusSesiApi>("/auth/me");
      return hasil?.pengguna ?? null;
    },
    masuk: async (username, sandi) => {
      const hasil = await klien.minta<{ pengguna: PenggunaApi }>({
        metode: "POST",
        jalur: "/auth/masuk",
        badan: { username, sandi },
      });
      return hasil.pengguna;
    },
    keluar: async () => {
      await klien.minta({ metode: "POST", jalur: "/auth/keluar" });
    },
  };
}
