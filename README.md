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
- **Notifikasi** — daftar motor yang masih dikerjakan di toko, dengan
  lencana jumlah pada ikon lonceng.
- **Pesan** — belum termasuk cakupan tahap ini; panelnya menyatakan itu
  tanpa menampilkan tabel contoh.
- **Pengaturan** — panel penunjuk ke Tambah produk bagian Sistem (profil
  bengkel, ukuran kertas nota, reset data demo).

Beranda, Kasir, Pembukuan, Tabelbase, Tambah produk, dan Notifikasi sudah
berisi data nyata. Pesan dan Pengaturan masih panel penunjuk, bukan halaman
penuh (ringkasan di bawah).

## Yang Sudah Tersedia

Pada tahap saat ini, repository sudah menyediakan fondasi antarmuka:

- Sidebar kiri yang bisa dibuka/ditutup — tertutup menampilkan ikon saja
  dengan tooltip hitam di sisi kanannya, terbuka menampilkan label teks
  di samping ikon. Di layar kecil, keadaan terbuka menjadi overlay.
- Pencarian nama barang berada di panel Beranda sendiri dan langsung
  menyaring tabel inventaris. Header lama dengan tombol cari berdasarkan
  gambar, lingkaran profil, dan dropdown akun sudah dihapus karena hanya
  hiasan tanpa fungsi.
- Area konten Beranda (halaman kasir): form pencarian sparepart (kategori,
  merk, tipe motor, nama/kode barang) di bagian atas dan tabel inventaris
  dengan kolom yang sama seperti tabel atas Stok Barang: No, Kode Part,
  Nama Sparepart, Merk, Tipe Motor, Kategori, Stok, Harga Jual, Rak.
  Beranda bukan katalog terpisah: baris, kolom, dan nilainya berasal dari
  tabel atas tab Stok Barang (Tambah produk), termasuk kolom tambahan
  buatan pengguna.
- Panel Pembukuan: dialog absensi mekanik dan daftar nama mekanik yang
  **hanya berisi mekanik yang absen (Hadir) hari itu**. Nama pada panel kiri
  berlaku seperti tab: mengklik nama mengganti isi panel kanan menjadi tabel
  servis milik mekanik itu saja (tidak pernah digabung lintas mekanik) dengan
  header tetap No., Tanggal, Jam Selesai, Sparepart Terpakai, Biaya Jasa,
  ditutup baris **Jumlah total** yang menjumlahkan Biaya Jasa mekanik tersebut
  pada tanggal yang sedang dibuka. Keadaan kosong di panel
  ini memakai label singkat tanpa paragraf panduan. Baris tabel berasal dari
  nota Kasir yang sudah LUNAS, jadi BAYAR dengan mekanik terpilih langsung
  menambah baris di tabel mekanik itu dan tidak pernah dobel untuk nomor nota
  yang sama (cetak ulang, Batal, Reset, atau pindah menu). Tidak ada tabel
  kedua di bawahnya: bagian **Kas Masuk Kasir** sudah dihapus dari halaman
  ini, sementara pencatatannya tetap berjalan di lapisan data
  (`bengkel.pembukuan.v1`) dan view API (`v_kas_masuk`). Untuk mekanik yang
  belum punya pekerjaan nyata hari itu, panel menampilkan **baris demo** dari
  `src/data/demoPembukuan.ts` (lihat penanda "Demo" di kepala kartu). Baris
  demo hanya tampilan: tidak pernah ditulis ke localStorage, tidak memakai
  nomor nota, tidak menyentuh stok maupun kas masuk, dan otomatis hilang
  begitu mekanik tersebut punya BAYAR nyata; tombol **Reset Data Demo** pada
  tab Sistem mematikannya. Absensi disimpan pada kunci
  `bengkel.mekanik.v1` bersama daftar mekanik, sehingga tab Mekanik, panel
  Pembukuan, dan dropdown Kasir membaca kehadiran yang sama.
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
  ikut diperbarui sehingga reload memakai stok terbaru. Transaksi lunas
  dicatat sebagai nota bernomor `TRX-YYYYMMDD-0001` pada kunci tersendiri,
  `bengkel.transaksi.v1`, dan bisa dibuka lagi lewat tombol **RIWAYAT NOTA
  HARIAN** di kalkulator (filter tanggal, Lihat, Cetak Ulang). Pilihan
  Nama Mekanik di footer hanya berisi mekanik berstatus Aktif yang sudah
  absen (Hadir) hari ini pada `bengkel.mekanik.v1`; bila belum ada absensi,
  dropdown hanya berisi "Tanpa Servis" tanpa teks bantuan tambahan. Nota yang
  sama juga menulis kas masuk ke Pembukuan dan satu baris ke Arsip
  penjualan, sekali saja per nomor nota. Panel kanan
  berisi kalkulator kembalian tunai (total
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
  formulir modal, serta notifikasi. Tab Mekanik sudah berisi data nyata:
  daftar mekanik (tambah/ubah/hapus, status Aktif atau Cuti, tarif yang
  disimpan sebagai kebijakan potongan lapak), absensi dan shift harian, serta
  rekap **Pendapatan Jasa**: seluruh biaya jasa servis dari nota LUNAS menjadi
  milik mekanik yang mengerjakannya, sedangkan nilai barang tetap milik toko
  yang dihitung dari nota Kasir LUNAS. Tab Servis juga sudah berisi data
  nyata untuk **motor menginap** (perbaikan besar seperti turun mesin): motor
  masuk dengan nomor polisi, tipe motor, pekerjaan, mekanik, dan jasa servis;
  status Menunggu, Dikerjakan, dan Selesai; sub-tab `MOTOR DI TOKO`,
  `SELESAI & KELUAR`, serta `JASA MENGINAP` yang merekap jasa penuh milik
  mekanik. Jasa servis menginap bersifat personal sehingga tab Servis tidak
  memotong stok dan tidak menulis nota; potongan sewa lapak masih nol sampai
  pemilik punya angka hasil survei lapangan. Ikon **Notifikasi** pada sidebar
  kini berisi daftar motor yang masih di toko beserta lencana jumlahnya, dan
  satu motor hilang dari daftar itu setelah dinyatakan selesai dan keluar.
  Perubahan tab Mekanik, Servis, Transaksi, dan Sistem disimpan di
  memori browser pada kunci masing-masing (`bengkel.mekanik.v1`,
  `bengkel.servis.v1`, `bengkel.transaksi.v1`, `bengkel.pembukuan.v1`,
  `bengkel.sistem.v1`), sehingga bertahan saat pindah menu maupun reload.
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
punya tata letak dan alur transaksi lengkap, memotong stok Beranda saat
lunas, menyimpan nota bernomor beserta riwayat harian, dan menulis kas
masuk ke Pembukuan serta Arsip penjualan sekali per nota. Tab Mekanik dan
Servis pada Tambah Produk sudah aktif, begitu juga tab Transaksi (daftar
nota harian, rekap bulanan, ekspor CSV) dan tab Sistem (profil bengkel,
ukuran kertas nota 58 mm atau 80 mm, reset data demo). Semuanya masih
tersimpan di memori browser; backend dan autentikasi pengguna belum ada.
Beranda menampilkan
hasil terbitan tabel Stok Barang (form filter + tabel) sebagai pola tata letak;
Pembukuan berisi satu tabel servis harian per mekanik dengan lima kolom tetap
dan baris Jumlah total; Tabelbase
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
| 4 | Penyimpanan transaksi kasir: nomor nota harian, riwayat nota, dan cetak ulang dari catatan tersimpan | selesai |
| 5 | Kasir menulis ke Pembukuan (kas masuk) dan Arsip penjualan, sekali per nota | selesai |
| 6 | Tab Mekanik pada Tambah produk: data mekanik, absensi dan shift harian, rekap komisi servis, satu sumber untuk dropdown Kasir | selesai |
| 7 | Tab Servis pada Tambah produk: antrian servis, status pengerjaan, estimasi biaya, dan kirim ke Kasir | selesai |
| 8 | Tab Transaksi dan Sistem: laporan harian, profil bengkel, printer nota, pengaturan | selesai |
| 11 | Renovasi penjualan barang dan jasa: buku barang toko tanpa jasa, pendapatan jasa 100 persen untuk mekanik, laporan harian lengkap | selesai (working tree) |
| 12 | Servis motor menginap: motor masuk/keluar, rekap jasa menginap per mekanik, panel Notifikasi berisi motor yang masih di toko | selesai (working tree) |
| 13 | Pembersihan sisa template: header lama (cari gambar, profil, dropdown akun), panel Pesan/Pengaturan yang meminjam Beranda, berkas tanpa pemakai | selesai (working tree) |
| 9 | Backend, database, autentikasi pengguna, dan deployment produksi | selesai (working tree) |
| 10 | Pemisahan tabel servis per mekanik di Pembukuan (dengan baris Jumlah total harian), data demo Pembukuan, dan dropdown Kasir mengikuti absensi hari ini | selesai (working tree) |

Catatan: karena bengkel bebas pajak, sub-tab "Pengaturan Pajak" pada menu
Sistem sudah dibuang pada tahap 8 dan tidak boleh dikembalikan.

Rencana teknis tahap 9 (stack, skema database, migrasi bertahap, hak akses,
environment, deployment, dan risiko) ada di
[docs/rencana-tahap-9.md](docs/rencana-tahap-9.md), dengan status pelaksanaan
9A-9F pada bagian 10. Panduan rilis dan CI ada di
[docs/deploy-tahap-9.md](docs/deploy-tahap-9.md), sedangkan rute API, variabel
lingkungan, dan uji ada di [api/README.md](api/README.md).

Aplikasi tetap berjalan penuh **tanpa backend**: `VITE_MODE_DATA` yang tidak
diset berarti mode `lokal` (localStorage). Backend dipakai hanya bila
dinyalakan manual:

```bash
cp .env.example .env     # isi DATABASE_URL dan SESSION_SECRET
npm run db:migrate       # skema + view Pembukuan
npm run db:seed          # admin pertama dan data contoh
npm run api:start        # API di http://localhost:3001
npm run uji:api          # uji integrasi (PostgreSQL tertanam)
npm run uji:lokal        # uji regresi mode lokal
```

Untuk mode server, build frontend dengan `VITE_MODE_DATA=server` dan
`VITE_API_BASE_URL=/api`.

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
