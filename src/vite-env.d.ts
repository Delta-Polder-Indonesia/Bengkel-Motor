/// <reference types="vite/client" />

/** Variabel lingkungan yang dibaca aplikasi. */
interface ImportMetaEnv {
  /** `lokal` (bawaan) atau `server`; lihat `src/data/repositori/modeData.ts`. */
  readonly VITE_MODE_DATA?: string;
  /** Alamat dasar API; kosong berarti `/api`. */
  readonly VITE_API_BASE_URL?: string;
}
