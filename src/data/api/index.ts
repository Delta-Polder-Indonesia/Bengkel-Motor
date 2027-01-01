/**
 * Pintu modul API: klien HTTP dan tipe pertukaran data.
 *
 * Komponen tidak pernah memanggil `fetch` langsung; semua permintaan lewat
 * klien ini dan semua bentuk data lewat `tipeRespons.ts`.
 */
export type {
  KodeGalatApi,
  PenggunaApi,
  PeranPengguna,
  ResponsGalat,
  RingkasanImporApi,
  StatusSesiApi,
} from "./tipeRespons";
export type { KlienApi, PilihanPermintaan } from "./klienApi";
export {
  alamatApiAwal,
  BATAS_WAKTU_MS,
  buatKlienApi,
  JALUR_API_BAWAAN,
  kesalahanApi,
  KesalahanApi,
  kodeDariStatus,
} from "./klienApi";
export type { KlienSesi } from "./sesi";
export { buatKlienSesi } from "./sesi";
