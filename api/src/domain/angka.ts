/**
 * Pembacaan angka dari data contoh.
 *
 * Harga barang di aplikasi tampil sebagai teks berformat, mis. "Rp 235.000",
 * sedangkan database menyimpan `numeric`. Semua jalur masuk (impor, simpan
 * master barang, seed) memakai fungsi di sini agar konversinya satu versi.
 */

/** Angka rupiah bulat dari "Rp 235.000", "235000", atau 235000. */
export function parseHarga(nilai: string | number | null | undefined): number {
  if (typeof nilai === "number") {
    return Number.isFinite(nilai) ? Math.round(nilai) : Number.NaN;
  }
  if (typeof nilai !== "string") return Number.NaN;
  const angka = nilai.replace(/[^\d]/g, "");
  if (!angka) return Number.NaN;
  return Number.parseInt(angka, 10);
}

/** Angka bulat biasa; NaN bila tidak bisa dibaca. */
export function parseBulat(nilai: string | number | null | undefined): number {
  if (typeof nilai === "number") {
    return Number.isFinite(nilai) ? Math.floor(nilai) : Number.NaN;
  }
  if (typeof nilai !== "string") return Number.NaN;
  const angka = nilai.replace(/[^\d-]/g, "");
  if (!angka) return Number.NaN;
  return Number.parseInt(angka, 10);
}
