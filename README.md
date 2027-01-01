# Panel Template untuk UMKM Bengkel Motor

Repository ini berisi template antarmuka panel berbasis React, TypeScript,
dan Vite yang dibangun sebagai fondasi aplikasi operasional untuk
**UMKM bengkel motor**. Repo ini bukan aplikasi bengkel yang selesai —
isinya adalah kerangka panel (sidebar, header, area konten) yang tata
letak, sistem komponen, dan aturan pengembangannya sudah rapi, sehingga
fitur-fitur bengkel dapat dibangun bertahap di atasnya tanpa mengacak
struktur yang sudah ada.

## Tujuan Repo

UMKM bengkel motor umumnya masih mencatat pekerjaan secara manual:
perintah kerja di kertas, stok sparepart tanpa sistem, dan pembukuan kas
yang terpisah dari operasional. Repository ini dibuat sebagai langkah
awal digitalisasi alur kerja tersebut melalui satu panel bersama untuk
pemilik, admin, dan mekanik.

Tujuan tersebut diterjemahkan menjadi modul-modul panel yang namanya
sudah tercermin pada navigasi kiri:

- **Beranda** — titik masuk utama dan ringkasan aktivitas bengkel.
- **Kasir** — halaman transaksi penjualan (POS): daftar barang yang dibeli,
  kalkulator kembalian tunai, dan ringkasan pembayaran.
- **Pembukuan** — fondasi pencatatan keuangan bengkel (kas masuk/keluar
  dari jasa servis dan penjualan sparepart).
- **Tabelbase** — membuka panel arsip penjualan dari referensi HTML.
- **Tambah produk** — membuka panel Tabelbase existing dengan data mekanik,
  servis, transaksi, stok, dan sistem; kontennya berbeda dari arsip.
- **Notifikasi & Pesan** — jalur komunikasi status pekerjaan dan informasi
  dari bengkel ke pelanggan.
- **Pengaturan** — pengaturan panel dan profil bengkel.

Nama-nama di atas adalah label navigasi pada tahap template. Template Beranda,
Pembukuan, Tabelbase, dan Tambah Produk sudah tersedia. Halaman modul lain
serta data bengkel nyata adalah arah pengembangan selanjutnya (ringkasan di bawah).

## Yang Sudah Tersedia

Pada tahap saat ini, repository sudah menyediakan fondasi antarmuka:

- Sidebar kiri yang bisa dibuka/ditutup — tertutup menampilkan ikon saja
  dengan tooltip hitam di sisi kanannya, terbuka menampilkan label teks
  di samping ikon. Di layar kecil, keadaan terbuka menjadi overlay.
- Header dengan pencarian nama barang yang langsung menyaring tabel
  inventaris, tombol cari berdasarkan gambar, serta kontrol profil dan
  dropdown akun, masing-masing dilengkapi tooltip. Di Beranda header
  disembunyikan; pencarian barang berada di panel Beranda sendiri.
- Area konten Beranda (halaman kasir): form pencarian sparepart (kategori,
  merk, tipe motor, nama/kode barang) di bagian atas dan tabel inventaris
  dengan kolom yang sama seperti tabel atas Stok Barang: No, Kode Part,
  Nama Sparepart, Merk, Tipe Motor, Kategori, Stok, Harga Jual, Rak.
  Beranda bukan katalog terpisah: baris, kolom, dan nilainya berasal dari
  tabel atas tab Stok Barang (Tambah produk), termasuk kolom tambahan
  buatan pengguna.
- Panel Pembukuan: dialog absensi mekanik, daftar nama harian di panel kiri,
  dan tabel jadwal 10 kolom. Memilih nama menampilkan pekerjaan personal
  mekanik tersebut di panel kanan. Saat ada absensi, tombol absensi mengisi
  lebar panel dan berada di bawahnya. Absensi disimpan sementara di state
  panel; nama dan hasil pekerjaan contoh hanya untuk pratinjau desain.
- Panel Kasir: tabel barang yang dibeli dengan latar putih. Judul dan
  urutan kolomnya sama persis dengan tabel Beranda (No, Kode Part, Nama
  Sparepart, Merk, Tipe Motor, Kategori, Stok, Harga Jual, Rak, plus kolom
  tambahan pengguna), lalu ditambah satu kolom khusus kasir: Jumlah.
  Bengkel motor ini bebas pajak, jadi tidak ada kolom diskon maupun
  subtotal + pajak; rincian uang tampil di kalkulator dan nota. Barang masuk dengan **mengklik nama barang di
  Beranda**; tidak ada kolom input barang di panel kasir. Setiap klik
  memunculkan notifikasi singkat, menambah lencana jumlah di menu Kasir,
  dan klik nama yang sama menambah qty baris. Jumlah yang melebihi stok
  Beranda ditolak. Saat BAYAR berhasil, stok Beranda dan master tabel atas
  berkurang sesuai jumlah beli, lalu simpanan `bengkel.stok-barang.v1`
  ikut diperbarui sehingga reload memakai stok terbaru. Panel kanan berisi kalkulator kembalian tunai (total
  tagihan, input tunai, aksi cepat print nota/buka laci/uang pas/edit
  qty/hapus item/reset, serta keypad angka), dan footer berisi ringkasan
  item/qty, pilihan mekanik, biaya jasa servis, subtotal, total, serta
  tombol Bayar. Klik baris memilih item, klik dua kali membuka dialog qty
  untuk mengubah jumlah barang; pintasan papan ketik F4, F12, Ctrl+D,
  panah atas/bawah, dan
  Escape mengikuti prototipe kasir.
- Panel Tabelbase: sidebar folder/kalender/filter, tabel arsip penjualan,
  toolbar tengah, grafik bulanan, dan modal input nota dari referensi HTML.
- Panel Tambah Produk (panel Tabelbase existing): tab Mekanik, Servis, Transaksi,
  Stok Barang, dan Sistem, menu samping, sub-tab, dua tabel, pencarian/filter,
  formulir modal, serta notifikasi. Perubahan data disimpan sementara di state panel; seluruh data
  contoh hanya untuk pratinjau desain.
- Alur Stok Barang memakai tiga tahap yang tidak saling menimpa:
  1. **Area kerja bawah** adalah tempat edit dengan daftar header yang sama
     seperti tabel atas (No, Kode Part, Nama Sparepart, Merk, Tipe Motor,
     Kategori, Stok, Harga Jual, Rak). Kolom No hanya nomor baris; sel lain
     dapat diubah, baris dan kolom dapat ditambah maupun dihapus.
  2. **Tambah Stok** memasukkan seluruh draft (edit dan barang baru) ke
     **tabel atas**. Draft yang tidak valid (kode/nama kosong, stok negatif,
     kode bentrok) dibuang agar tidak menjadi data hantu.
  3. **Tabel atas** adalah area review: satu skema kanonik berisi No, Kode
     Part, Nama Sparepart, Merk, Tipe Motor, Kategori, Stok, Harga Jual, Rak.
  4. **Terapkan** hanya menerbitkan tabel atas (hasil review) ke Beranda.
     Selama masih ada draft di area kerja, Terapkan menolak dan meminta
     Tambah Stok lebih dulu, sehingga tidak ada draft yang melompat ke tabel
     atas maupun ke Beranda tanpa direview.
  5. **Simpan** menyimpan keadaan modul Stok Barang (tabel atas, baris draft
     area kerja, skema kolom, tampilan Beranda terakhir, serta keadaan
     terbit untuk Batal) ke memori browser memakai `localStorage` sebagai
     penyimpanan demo. Simpan tidak menerbitkan apa pun ke Beranda, dan data
     hanya bertahan di browser yang dipakai (belum ada backend/database).
  6. **Batal** membuang perubahan yang belum diterbitkan: draft area kerja
     dikosongkan dan tabel atas langsung disinkronkan dengan isi Beranda,
     sehingga keduanya kembali sama tanpa perlu Terapkan ulang.
     Draft juga tetap hidup saat pengguna berpindah menu, karena nilainya
     disimpan di `App.tsx`.
- Arsitektur komponen satu pintu: semua komponen hanya diexport melalui
  `src/components/index.ts`, ikon melalui `src/components/icons/index.ts`,
  dan data melalui `src/data/index.ts`.
- CSS per komponen (CSS Module terkurung di file komponennya), bukan satu
  file CSS global.
- Tooltip yang dapat dipakai ulang untuk tombol-tombol ikon.

## Status Pengembangan

Repository ini berada pada **tahap template antarmuka**. Halaman Kasir sudah
punya tata letak dan alur transaksi lengkap dengan katalog contoh, tetapi
belum tersambung ke master Stok Barang, Pembukuan, maupun Beranda dan belum
menyimpan transaksi ke mana pun; penyambungannya dikerjakan bertahap.
Beranda menampilkan
hasil terbitan tabel Stok Barang (form filter + tabel) sebagai pola tata letak;
Pembukuan berisi template jadwal mekanik dengan tabel 10 kolom; Tabelbase
membuka arsip penjualan dari HTML, sedangkan Tambah Produk membuka panel
existing dengan dua tabel dan data contoh untuk pratinjau desain. Halaman modul
lain dan data bengkel nyata belum ada.
Belum ada backend, database,
autentikasi, maupun transaksi yang berjalan. Struktur kode sengaja dibuat
agar tahap berikutnya tinggal mengisi halaman dan data per modul, bukan
merombak fondasi.

## Arah Pengembangan

Pengerjaan berjalan bertahap per modul, bukan sekali jadi. Tahapan di bawah
adalah urutan yang disepakati; satu tahap diselesaikan dan diuji dulu sebelum
tahap berikutnya dimulai.

| Tahap | Lingkup | Status |
| --- | --- | --- |
| 1 | Kerangka halaman Kasir: tabel tagihan, kalkulator tunai, footer, nota, dan penambahan barang lewat klik nama di Beranda | selesai |
| 2 | Penyeragaman header kasir dengan Beranda dan aturan bebas pajak (tanpa diskon, tanpa kolom pajak) | selesai |
| 3 | Kasir memotong stok: validasi jumlah terhadap stok Beranda, potong sekali saat lunas, simpanan browser ikut diperbarui | selesai |
| 4 | Penyimpanan transaksi kasir: nomor nota, riwayat nota harian, cetak ulang | berikutnya |
| 5 | Kasir menulis ke Pembukuan (kas masuk) dan Arsip penjualan | belum |
| 6 | Tab Mekanik pada Tambah produk: data mekanik, absensi dan shift, komisi servis | belum |
| 7 | Tab Servis pada Tambah produk: antrian, status pengerjaan, estimasi biaya | belum |
| 8 | Tab Transaksi dan Sistem: laporan harian, profil bengkel, printer nota, pengaturan | belum |
| 9 | Backend, database, autentikasi pengguna, dan deployment produksi | belum |

Catatan: karena bengkel bebas pajak, sub-tab "Pengaturan Pajak" pada menu
Sistem tidak akan dipakai dan bisa dibuang saat tahap 8 dikerjakan.

Rincian tahapan, urutan pengerjaan, dan kriteria selesainya ada di
[.agent.md](.agent.md).

## Kontribusi

Kontribusi dalam bentuk issue maupun pull request diterima — lihat
[CONTRIBUTING.md](CONTRIBUTING.md) untuk standar kode dan alur kerjanya.
Perubahan besar sebaiknya didiskusikan dulu lewat Issue sebelum dikerjakan.

## Keamanan

Laporan kerentanan **tidak** disampaikan melalui issue publik. Ikuti
kebijakan di [SECURITY.md](SECURITY.md). Jangan pula memasukkan kredensial,
kunci API, atau data pelanggan nyata ke dalam commit.

## Melaporkan Masalah

Gunakan tab **Issues** dan pilih template yang sesuai (laporan bug atau
permintaan fitur, tersedia di `.github/ISSUE_TEMPLATE/`). Sertakan langkah
reproduksi dan, bila relevan, tangkapan layar.

## Otomatisasi GitHub

Repository ini dilengkapi workflow GitHub Actions:

- **CI** (`.github/workflows/ci.yml`) — menjalankan pemeriksaan tipe
  TypeScript dan build produksi pada setiap push dan pull request ke
  branch `main`.
- **Deploy GitHub Pages** (`.github/workflows/pages.yml`) — membangun
  situs dan menerbitkannya ke GitHub Pages pada setiap push ke `main`.
  Agar deployment berjalan, sumber GitHub Pages pada pengaturan repository
  perlu diatur ke **GitHub Actions**.

Dependabot (`.github/dependabot.yml`) memeriksa pembaruan dependensi npm
dan GitHub Actions secara berkala.

## Lisensi

Repository ini dilisensikan di bawah **MIT License** — lihat
[LICENSE](LICENSE).
