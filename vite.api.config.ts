import { defineConfig } from "vite";

/**
 * Build khusus API Tahap 9.
 *
 * Hasilnya satu berkas ESM di `api/dist/main.js` yang dijalankan Node 20.
 * Dependensi runtime (fastify, pg, zod, @noble/hashes) tetap eksternal dan
 * diambil dari `node_modules`, sedangkan kode TypeScript di `api/src` dan
 * tipe domain di `src/data` ikut dibundel.
 */
export default defineConfig({
  build: {
    ssr: "api/src/main.ts",
    outDir: "api/dist",
    target: "node20",
    emptyOutDir: true,
    minify: false,
    sourcemap: true,
  },
});
