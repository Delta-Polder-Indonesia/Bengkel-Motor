/**
 * Pintu lapisan repositori 9A.
 *
 * `repositoriAktif()` mengembalikan instance yang mengikuti `VITE_MODE_DATA`.
 * Bawaannya memakai localStorage, jadi Tahap 1-8 tetap berjalan penuh tanpa
 * backend. Komponen tetap memakai state di `App.tsx` pada tahap ini;
 * pemakaian repositori dimulai pada 9D saat satu domain dipindah ke server.
 *
 * Instance dibuat malas (bukan `const` di tingkat modul) agar mode lokal
 * tidak menjalankan kode jaringan saat pintu data diimpor.
 */
import type { KlienApi } from "../api";
import { buatRepositoriHttp } from "./repositoriHttp";
import { buatRepositoriLokal } from "./repositoriLokal";
import { modeDataAktif } from "./modeData";
import type { ModeData, RepositoriBengkel } from "./tipeRepositori";

/**
 * Membuat kumpulan repositori sesuai mode. Mode lokal tidak pernah membuat
 * klien HTTP, sehingga build tanpa backend tetap bersih.
 */
export function buatRepositori(
  mode: ModeData = modeDataAktif(),
  klien?: KlienApi,
): RepositoriBengkel {
  if (mode === "server") return buatRepositoriHttp(klien);
  return buatRepositoriLokal();
}

let simpananRepositori: RepositoriBengkel | null = null;

/**
 * Repositori aktif untuk aplikasi; `mode` menunjukkan sumber datanya.
 * Dibuat sekali lalu dipakai ulang.
 */
export function repositoriAktif(): RepositoriBengkel {
  if (!simpananRepositori) simpananRepositori = buatRepositori();
  return simpananRepositori;
}

export type {
  BarisBayarServer,
  HasilBayarServer,
  IsiStok,
  PermintaanBayarServer,
  ModeData,
  NamaDomain,
  RepositoriBengkel,
  RepositoriMekanik,
  RepositoriPembukuan,
  RepositoriServis,
  RepositoriSistem,
  RepositoriStok,
  RepositoriTransaksi,
} from "./tipeRepositori";
export { KesalahanRepositori } from "./tipeRepositori";
export { bacaModeData, MODE_DATA_BAWAAN, modeDataAktif } from "./modeData";
export {
  buatRepositoriMekanikLokal,
  buatRepositoriPembukuanLokal,
  buatRepositoriLokal,
  buatRepositoriServisLokal,
  buatRepositoriSistemLokal,
  buatRepositoriStokLokal,
  buatRepositoriTransaksiLokal,
} from "./repositoriLokal";
export {
  buatRepositoriHttp,
  buatRepositoriMekanikHttp,
  buatRepositoriPembukuanHttp,
  buatRepositoriServisHttp,
  buatRepositoriSistemHttp,
  buatRepositoriStokHttp,
  buatRepositoriTransaksiHttp,
} from "./repositoriHttp";
