/**
 * Bantuan tanggal untuk halaman Pembukuan.
 *
 * Tabel servis per mekanik tinggal di `servisMekanik.ts` dan tabel kas masuk
 * Kasir tinggal di `kasirPembukuan.ts`; berkas ini hanya menyimpan format
 * tanggal yang dipakai header serta absensi. Tidak ada lagi data contoh
 * pekerjaan di sini: isi tabel servis sepenuhnya berasal dari nota Kasir yang
 * sudah LUNAS, supaya data template tidak pernah menimpa catatan nyata.
 */

/** Tanggal hari ini dalam format ISO agar mudah dibandingkan per hari. */
export function tanggalHariIni(): string {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
  const tanggal = String(sekarang.getDate()).padStart(2, "0");
  return `${tahun}-${bulan}-${tanggal}`;
}

const formatterTanggalPanjang = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Format tanggal lengkap untuk header, misalnya 30 Desember 2026. */
export function formatTanggalPanjang(iso: string): string {
  const tanggal = new Date(`${iso}T00:00:00`);
  return Number.isNaN(tanggal.getTime())
    ? iso
    : formatterTanggalPanjang.format(tanggal);
}
