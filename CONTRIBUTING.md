# Panduan Kontribusi

Terima kasih sudah mempertimbangkan untuk berkontribusi. Repository ini
adalah template panel untuk UMKM bengkel motor yang dikembangkan bertahap,
sehingga perubahan kecil dan terfokus sangat dihargai.

## Sebelum memulai

Untuk perubahan besar (fitur halaman baru, perubahan arsitektur, perubahan
nama modul), buka Issue terlebih dahulu untuk didiskusikan sebelum
dikerjakan. Untuk perbaikan kecil dan jelas, pull request langsung dapat
dibuat.

## Standar kode

Standar arsitektur lengkapnya ada di [.agent.md](.agent.md). Ringkasannya:

- Semua komponen diexport melalui satu pintu `src/components/index.ts`;
  ikon melalui `src/components/icons/index.ts`; data melalui
  `src/data/index.ts`. Jangan import langsung ke file komponen lain
  lintas kelompok.
- Setiap komponen membawa `*.module.css`-nya sendiri. Jangan membuat
  file CSS global baru.
- Ikon adalah salinan persis dari sumbernya — jangan menggambar ulang
  ikon yang sudah ada.
- TypeScript berjalan dalam mode strict; build harus bersih tanpa
  menonaktifkan aturan pemeriksa.
- Tombol ikon ber-Tooltip memakai `aria-label`, bukan atribut `title`.
- Bahasa dokumentasi dan antarmuka: Bahasa Indonesia, tanpa emoji.

## Alur pull request

1. Buat branch dengan nama deskriptif (mis. `feat/tabel-halaman`,
   `fix/tooltip-kartu`).
2. Kerjakan perubahan sekecil mungkin dan fokus pada satu tujuan.
3. Jalankan `npm run build` dan pastikan bersih.
4. Periksa tampilan di browser (desktop dan mobile) bila menyentuh
   antarmuka atau layout.
5. Perbarui dokumentasi bila struktur atau perilaku berubah.
6. Isi template pull request dan jelaskan perubahan serta cara mengujinya.

## Pesan commit

Gunakan pesan singkat yang jelas, diawali kategori bila membantu:
`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`. Contoh:
`feat: tambah tooltip pada tombol kamera header`.

## Yang tidak boleh ikut ter-commit

- Folder `node_modules/` dan hasil build `dist/`.
- File `.env` atau secret/kredensial apa pun.
- Tangkapan layar audit, berkas sementara, dan data nyata pelanggan.

## Pelaporan bug dan permintaan fitur

Gunakan template pada tab **Issues** (bug report / feature request).
Untuk kerentanan keamanan, ikuti [SECURITY.md](SECURITY.md) — jangan
laporkan melalui issue publik.
