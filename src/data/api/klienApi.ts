/**
 * Klien HTTP tipis untuk API Tahap 9.
 *
 * Belum dipakai saat `VITE_MODE_DATA=lokal` (bawaan), sehingga perilaku
 * Tahap 1-8 tidak berubah. Lapisan ini hanya menyiapkan jalur: alamat dasar,
 * penyertaan cookie sesi, penanganan galat yang seragam, dan kunci idempoten
 * untuk permintaan yang tidak boleh berulang.
 *
 * Aturan penting:
 * - Cookie sesi selalu ikut (`credentials: "include"`), tidak ada token di
 *   localStorage.
 * - Setiap permintaan mengirim `X-Requested-With` sebagai penanda permintaan
 *   dari aplikasi (menutup CSRF lintas situs).
 * - Galat server diterjemahkan menjadi `KesalahanApi` dengan `kode` yang
 *   stabil, bukan teks bebas.
 */
import type { KodeGalatApi, ResponsGalat } from "./tipeRespons";

/** Alamat dasar bawaan bila `VITE_API_BASE_URL` tidak diisi. */
export const JALUR_API_BAWAAN = "/api";

/** Lama tunggu satu permintaan sebelum dianggap gagal jaringan. */
export const BATAS_WAKTU_MS = 15000;

export interface PilihanPermintaan {
  metode?: "GET" | "POST" | "PUT" | "DELETE";
  /** Jalur relatif terhadap alamat dasar, mis. `/stok`. */
  jalur: string;
  badan?: unknown;
  /**
   * Kunci anti dobel untuk permintaan tulis yang tidak boleh diulang.
   * Contoh pemakaian nanti: satu kunci per percobaan BAYAR di Kasir.
   */
  kunciIdempoten?: string;
  sinyal?: AbortSignal;
}

export interface KlienApi {
  readonly dasar: string;
  /** Permintaan umum; melempar `KesalahanApi` bila gagal. */
  minta<T>(pilihan: PilihanPermintaan): Promise<T>;
  ambil<T>(jalur: string, sinyal?: AbortSignal): Promise<T>;
  simpan<T>(jalur: string, badan: unknown, kunciIdempoten?: string): Promise<T>;
}

/** Galat API dengan kode stabil dan status HTTP asli. */
export class KesalahanApi extends Error {
  readonly status: number;
  readonly kode: KodeGalatApi | string;
  readonly detail?: unknown;

  constructor(
    status: number,
    kode: KodeGalatApi | string,
    pesan: string,
    detail?: unknown,
  ) {
    super(pesan);
    this.name = "KesalahanApi";
    this.status = status;
    this.kode = kode;
    this.detail = detail;
  }
}

/** Apakah sebuah nilai adalah `KesalahanApi`. */
export function kesalahanApi(nilai: unknown): nilai is KesalahanApi {
  return nilai instanceof KesalahanApi;
}

/** Kode galat dari status HTTP, mengikuti kesepakatan `tipeRespons.ts`. */
export function kodeDariStatus(status: number): KodeGalatApi {
  if (status === 401) return "SESI_BERAKHIR";
  if (status === 403) return "TANPA_AKSES";
  if (status === 405) return "HANYA_BACA";
  if (status === 409) return "KONFLIK";
  if (status >= 500) return "SERVER";
  return "VALIDASI";
}

/**
 * Alamat dasar API: `VITE_API_BASE_URL` bila diisi, selain itu `/api`
 * sehingga frontend dan API bisa berada di satu domain saat rilis.
 */
export function alamatApiAwal(): string {
  const dariEnv = import.meta.env.VITE_API_BASE_URL;
  const bersih = typeof dariEnv === "string" ? dariEnv.trim() : "";
  const dasar = bersih || JALUR_API_BAWAAN;
  return dasar.endsWith("/") ? dasar.slice(0, -1) : dasar;
}

function badanGalat(mentah: unknown): ResponsGalat | null {
  if (!mentah || typeof mentah !== "object") return null;
  const data = mentah as Partial<ResponsGalat>;
  if (typeof data.kode !== "string" || typeof data.pesan !== "string") {
    return null;
  }
  return { kode: data.kode, pesan: data.pesan, detail: data.detail };
}

/**
 * Membuat klien API. `ambilFetch` bisa diganti pada uji supaya tidak perlu
 * server sungguhan.
 */
export function buatKlienApi(
  dasar: string = alamatApiAwal(),
  ambilFetch: typeof fetch | null = null,
): KlienApi {
  const akar = dasar.endsWith("/") ? dasar.slice(0, -1) : dasar;

  const jalankan = async <T>(pilihan: PilihanPermintaan): Promise<T> => {
    const kirim = ambilFetch ?? globalThis.fetch?.bind(globalThis);
    if (!kirim) {
      throw new KesalahanApi(
        0,
        "JARINGAN",
        "Browser ini tidak mendukung permintaan jaringan.",
      );
    }

    const kendali = new AbortController();
    const pewaktu = setTimeout(() => kendali.abort(), BATAS_WAKTU_MS);
    if (pilihan.sinyal) {
      if (pilihan.sinyal.aborted) kendali.abort();
      else pilihan.sinyal.addEventListener("abort", () => kendali.abort(), {
        once: true,
      });
    }

    const kepala: Record<string, string> = {
      Accept: "application/json",
      "X-Requested-With": "bengkel-motor",
    };
    if (pilihan.badan !== undefined) {
      kepala["Content-Type"] = "application/json";
    }
    if (pilihan.kunciIdempoten) {
      kepala["Idempotency-Key"] = pilihan.kunciIdempoten;
    }

    let jawaban: Response;
    try {
      jawaban = await kirim(`${akar}${pilihan.jalur}`, {
        method: pilihan.metode ?? (pilihan.badan === undefined ? "GET" : "POST"),
        headers: kepala,
        credentials: "include",
        body:
          pilihan.badan === undefined ? undefined : JSON.stringify(pilihan.badan),
        signal: kendali.signal,
      });
    } catch {
      throw new KesalahanApi(
        0,
        "JARINGAN",
        "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      clearTimeout(pewaktu);
    }

    const teks = await jawaban.text();
    let isi: unknown = null;
    if (teks) {
      try {
        isi = JSON.parse(teks);
      } catch {
        isi = null;
      }
    }

    if (!jawaban.ok) {
      const galat = badanGalat(isi);
      throw new KesalahanApi(
        jawaban.status,
        galat?.kode ?? kodeDariStatus(jawaban.status),
        galat?.pesan ?? "Permintaan ditolak server.",
        galat?.detail ?? isi,
      );
    }

    return isi as T;
  };

  return {
    dasar: akar,
    minta: jalankan,
    ambil: <T>(jalur: string, sinyal?: AbortSignal) =>
      jalankan<T>({ jalur, sinyal }),
    simpan: <T>(jalur: string, badan: unknown, kunciIdempoten?: string) =>
      jalankan<T>({ metode: "PUT", jalur, badan, kunciIdempoten }),
  };
}
