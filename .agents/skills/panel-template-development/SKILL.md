---
name: panel-template-development
description: Mengembangkan dan mengaudit panel template UMKM bengkel motor ini (React + TypeScript + Vite, satu pintu komponen, CSS Modules per komponen). Gunakan setiap kali mengubah komponen, CSS, tooltip, sidebar, data, atau dokumentasi repo ini, termasuk menyiapkan perubahan untuk GitHub Actions/Pages.
---

# Skill: Pengembangan Panel Template Bengkel

## Konteks proyek

Proyek ini adalah template antarmuka panel untuk UMKM bengkel motor.
Panel kiri mempunyai modul Beranda, Kasir, Pembukuan, Tabelbase, Tambah
produk, Notifikasi, Pesan, dan Pengaturan. Beranda, Kasir, Pembukuan,
Tabetbase, Tambah produk, dan Notifikasi sudah berisi data nyata; Pesan dan
Pengaturan hanya panel penunjuk (`InfoPanel`) tanpa data. Jangan mengarang
fitur yang belum ada seolah-olah sudah jalan, dan jangan meminjamkan panel
Beranda untuk menu lain.

Notifikasi berisi motor yang masih dikerjakan di toko (modul Servis motor
menginap), bukan peringatan stok. Tab Servis memakai hitungan personal:
jasa servis 100 persen milik mekanik dengan potongan lapak nol sampai pemilik
punya angka hasil survei lapangan.

## Aturan inti

1. **Satu pintu.** Import komponen dari `src/components/index.ts`, ikon
   dari `src/components/icons/index.ts`, data dari `src/data/index.ts`,
   dan Tooltip dari `src/components/tooltip/index.ts`. Import langsung
   file saudara hanya di dalam satu kelompok folder, bukan antar folder.
2. **CSS mengikuti pemiliknya.** Buat atau ubah `*.module.css` di samping
   komponennya. Jangan membuat CSS global baru. Benteng satu-satunya
   adalah fondasi di `src/App.module.css`.
3. **Salin ikon persis.** Jangan menggambar ulang ikon. Satu ikon adalah
   satu file komponen dan satu export di pintu ikon.
4. **Data sebagai array.** Konten berulang disimpan di `src/data/` dan
   dirender dengan `.map()`, bukan disalin sebagai JSX berulang.
5. **Tooltip untuk tombol ikon.** Bungkus dengan `Tooltip`, beri tombol
   `aria-label` yang sama, dan jangan sisakan atribut `title` native.
   Sidebar yang tertutup memakai `side="right"`; header dan tombol kartu
   memakai `side="bottom"` dengan `align="end"` bila di tepi kanan.
6. **Keadaan sidebar.** State terbuka/tertutup milik `App.tsx`
   (`isSidebarExpanded`) karena konten utama ikut bergeser. State aktif
   navigasi tetap di internal `Sidebar`.
7. **Bahasa dan nada.** UI serta dokumentasi memakai Bahasa Indonesia
   yang rapi dan tanpa emoji, terutama README publik.

## Alur kerja

1. Baca file pemilik: komponen TSX, CSS Module-nya, data terkait, dan
   pintu barrel kelompoknya.
2. Tulis perubahan kecil terfokus pada file-file tersebut.
3. Daftarkan file baru di `index.ts` kelompok, lalu re-export ke pintu
   atasnya bila perlu dipakai lintas kelompok.
4. Jalankan `npm run build`; perbaiki semua error TypeScript strict.
5. Audit di browser pada viewport yang relevan (minimal desktop dan
   390px bila menyentuh layout):
   - lebar sidebar, konten utama, dan kartu terukur masuk akal;
   - tidak ada overflow horizontal;
   - tooltip muncul di posisi yang benar saat hover dan fokus;
   - sidebar terbuka/tertutup tetap simetris setelah perubahan.
6. Bila struktur, nama modul, workflow, atau perilaku berubah, perbarui
   `README.md`, `.agent.md`, dan skill ini seperlunya.

## Jebakan yang pernah terjadi — jangan diulang

- **Konten setengah layar:** pada aplikasi React, `display: flex` wadah
  utama harus berada di `#root`, bukan dibiarkan di `body`; di HTML sumber
  keduanya memang elemen yang sama, di React tidak.
- **Tooltip dobel:** atribut `title` pada tombol ber-Tooltip menampilkan
  tooltip bawaan browser di belakang tooltip custom.
- **Tombol bawah tidak full-width:** wadah flex dengan `align-items`
  bawaan menyusut mengikuti isi; wadah seperti `.sidebarBottom` perlu
  `width: 100%` dan `align-items: stretch` saat sidebar terbuka.
- **Tooltip tepi layar:** tombol di kanan layar jangan memakai
  `side="right"`; pakai bawah dengan `align="end"`.
- **Klaim berlebih:** slot placeholder bukan data bengkel nyata. Jangan
  menambahkan `<img>`, data pelanggan, harga, atau transaksi palsu yang
  tampak seperti fitur produksi kecuali diminta secara eksplisit.

## Checklist selesai

- Build TypeScript/Vite bersih.
- Tidak ada CSS global baru dan tidak ada import yang melanggar pintu.
- Tidak ada `title` native pada tombol yang dibungkus Tooltip.
- Tampilan desktop dan mobile sudah diaudit, bukan hanya dibaca.
- Dokumentasi terdampak sudah diperbarui.
- Tidak ada secret, `node_modules/`, `dist/`, atau artefak audit
  yang ikut masuk perubahan.
