/**
 * Galat HTTP yang dipakai seluruh API.
 *
 * Kodenya sama dengan yang dipakai klien pada `src/data/api/tipeRespons.ts`,
 * sehingga UI bisa memilih pesan tanpa mencocokkan teks.
 */
export type KodeGalat =
  | "VALIDASI"
  | "SESI_BERAKHIR"
  | "TANPA_AKSES"
  | "KONFLIK"
  | "HANYA_BACA"
  | "TIDAK_DITEMUKAN"
  | "JARINGAN"
  | "SERVER";

export class KesalahanHttp extends Error {
  readonly status: number;
  readonly kode: KodeGalat;
  readonly detail?: unknown;

  constructor(
    status: number,
    kode: KodeGalat,
    pesan: string,
    detail?: unknown,
  ) {
    super(pesan);
    this.name = "KesalahanHttp";
    this.status = status;
    this.kode = kode;
    this.detail = detail;
  }
}

export const galatValidasi = (pesan: string, detail?: unknown) =>
  new KesalahanHttp(400, "VALIDASI", pesan, detail);

export const galatSesi = (pesan = "Sesi tidak ditemukan atau sudah berakhir.") =>
  new KesalahanHttp(401, "SESI_BERAKHIR", pesan);

export const galatAkses = (pesan = "Peran Anda tidak berhak melakukan ini.") =>
  new KesalahanHttp(403, "TANPA_AKSES", pesan);

export const galatKonflik = (pesan: string, detail?: unknown) =>
  new KesalahanHttp(409, "KONFLIK", pesan, detail);

export const galatHanyaBaca = (pesan: string) =>
  new KesalahanHttp(405, "HANYA_BACA", pesan);
