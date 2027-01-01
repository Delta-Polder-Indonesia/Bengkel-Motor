# Rencana Renovasi: Penjualan Barang Toko dan Jasa Mekanik

Status: **tahap A sampai D sudah dikerjakan di working tree**, tab Servis
masih ditunda. Dokumen ini disusun dari jawaban pemilik bengkel pada sesi
diskusi: mekanik dan toko bekerja sama, tetapi hitungannya personal. Tab Servis sengaja
**ditunda** sampai pemilik punya keputusan bentuk.

## 1. Keputusan yang sudah disepakati

1. Mekanik mengambil sparepart dari toko tanpa membayar di depan.
2. Setelah servis selesai, mekanik melapor kepada pemilik toko.
3. **Pemilik toko yang mengetik semuanya di Kasir**: memilih nama barang yang
   dipakai beserta jumlahnya, lalu mengisi biaya jasa.
4. **Stok baru berkurang ketika tombol BAYAR ditekan**, bukan saat barang
   diambil.
5. BAYAR menerbitkan **satu nota** yang memuat rincian nama sparepart dan jasa.
6. Uang terbelah otomatis: **jasa 100 persen milik mekanik**, **barang milik
   toko**. Potongan lapak/sewa lapak belum berlaku dan akan diatur kemudian.
7. **Kasir / Nota** pada tab Transaksi hanya memuat **nilai barang milik toko**,
   tanpa hitungan jasa, tanpa kolom mekanik.
8. **Laporan Harian** memuat **seluruh transaksi hari itu**: barang dan jasa,
   termasuk nota pelanggan yang membeli tanpa jasa.
9. Data mekanik yang diisi pemilik hanya absensi; absensi tetap satu sumber
   untuk Pembukuan dan dropdown Kasir.

## 2. Ruang lingkup

Dikerjakan:

- Rekap pendapatan jasa per mekanik (100 persen jasa, menggantikan rekap
  komisi persen/nominal).
- Pemisahan ledger: buku penjualan barang toko, pendapatan jasa mekanik, dan
  laporan harian gabungan.
- Tab Transaksi: bagian Kasir / Nota menjadi buku barang; Laporan Harian
  menjadi buku lengkap.
- Penegasan alur Kasir: keranjang barang dari stok toko, jasa terpisah, stok
  berkurang saat BAYAR, satu nota untuk pelanggan.

Ditunda:

- **Tab Servis** (antrian SRV-xx, status pengerjaan, kirim ke Kasir). Bentuk
  barunya belum diputuskan; untuk sementara tidak diubah dan tidak dihapus.
- Potongan lapak / sewa lapak.
- Dua dokumen nota terpisah (tidak dipakai: pelanggan tetap menerima satu nota).

## 3. Alur Kasir yang berlaku

1. Mekanik melapor kepada pemilik: barang apa saja yang dipakai dan berapa
   biaya jasanya.
2. Pemilik membuka Kasir, menambahkan barang dari daftar stok toko sampai nama
   dan jumlahnya cocok dengan laporan mekanik.
3. Pemilik memilih **Nama Mekanik** (hanya mekanik yang absen Hadir hari itu)
   dan mengisi **Jasa Servis**.
4. BAYAR: stok barang berkurang, nota bernomor terbit satu kali, dan nilainya
   dipecah untuk dua pemilik.
5. Cetak ulang, Batal, Reset, atau pindah menu tidak pernah menambah baris
   kedua; kunci idempotennya nomor nota.

## 4. Tiga ledger dan pemiliknya

| Ledger | Isi | Milik | Sumber tampilan |
| --- | --- | --- | --- |
| Buku penjualan barang | Nama barang, qty, nilai barang; tanpa jasa; tanpa nama mekanik | Toko | Transaksi, bagian Kasir / Nota |
| Pendapatan jasa mekanik | Biaya jasa tiap nota per mekanik, total harian | Mekanik | Tab Mekanik (rekap) dan tabel servis per mekanik di Pembukuan |
| Laporan harian | Semua nota hari itu: barang, jasa, total dibayar pelanggan | Bengkel (gambaran utuh) | Transaksi, bagian Laporan Harian |

Catatan: nilai jasa **tidak** dihitung sebagai penjualan toko. Barang yang
dipakai mekanik tetap tercatat sebagai penjualan barang toko karena stok toko
yang berkurang.

## 5. Perubahan per modul

### 5.1 Lapisan data

- `src/data/mekanik.ts`: tambah `rekapPendapatanJasa(nota, mekanik, tanggal?)`
  yang menjumlahkan `jasaServis` setiap nota per mekanik (100 persen). Rekap
  komisi persen/nominal tidak lagi dipakai untuk perhitungan; `tarif` tetap
  disimpan sebagai tempat kebijakan potongan lapak nanti.
- `src/data/laporan.ts`: tambah baris khusus buku barang
  (`barisPenjualanBarang`: nomor, jam, jumlah qty, nilai barang) dan rekap
  harian barang (`rekapBarangHarian`), tanpa menyentuh `rekapHarian` yang sudah
  lengkap.
- `src/data/laporan.ts`: tambah `teksCsvPenjualanBarang` untuk ekspor buku
  barang; `teksCsvLaporan` tetap untuk laporan harian lengkap.
- Semua fungsi tetap murni dan hanya membaca nota; tidak ada penulisan baru ke
  localStorage.

### 5.2 Kasir

- Tidak ada perubahan bentuk nota: struk tetap satu lembar, memuat nama
  sparepart dan satu baris jasa dengan nama mekanik.
- Dipastikan jasa tidak pernah masuk hitungan barang: total nota tetap
  `subtotal barang + jasa servis`, tanpa pajak dan tanpa diskon.
- Keranjang tetap diisi pemilik dengan mengklik nama barang, ditambah validasi
  stok dan potong stok saat BAYAR seperti sekarang.

### 5.3 Tab Transaksi, bagian Kasir / Nota

- Kolom: No, No. Nota, Jam, Jumlah Barang (qty), Nilai Barang.
- Tanpa kolom Mekanik, tanpa angka Jasa, tanpa Total gabungan.
- Hanya nota yang punya barang (nilai barang lebih dari nol) yang tampil; nota
  jasa saja tidak muncul di buku barang.
- Ringkasan bagian ini hanya menjumlahkan nilai barang.

### 5.4 Tab Transaksi, bagian Laporan Harian

- Tetap memuat semua nota: jumlah nota, total qty, nilai barang, nilai jasa,
  dan total dibayar pelanggan.
- Nota tanpa jasa tetap ikut terhitung (nilai jasanya nol).
- Ekspor CSV tetap mencakup seluruh kolom laporan harian.

### 5.5 Tab Mekanik

- Tabel rekap berubah dari "Komisi" menjadi "Pendapatan Jasa": jasa penuh per
  mekanik, per tanggal atau keseluruhan, dengan total di bawah tabel.
- Kolom tarif dipertahankan sebagai catatan kebijakan (belum memotong apa pun),
  diberi keterangan bahwa potongan lapak belum aktif.
- Absensi dan master mekanik tidak berubah.

### 5.6 Pembukuan

- Tidak berubah: nama mekanik yang absen menjadi navigasi panel kiri, panel
  kanan menampilkan tabel servis milik satu mekanik, header tetap
  `No. | Tanggal | Jam Selesai | Sparepart Terpakai | Biaya Jasa`, dan baris
  Jumlah total harian tetap ada.
- Data demo Pembukuan masih aktif dan akan dihapus atas permintaan pemilik.

### 5.7 API dan database

- Tidak perlu migrasi: `transactions` sudah memisahkan `subtotal` (barang) dan
  `jasa_servis`, `transaction_items` sudah menyimpan barang per nota, dan
  `v_kas_masuk` sudah memecah kategori Sparepart dan Jasa Servis.
- `GET /api/transaksi` sudah mengembalikan kedua nilai, jadi rekap jasa per
  mekanik bisa dihitung di klien dari data yang sama pada mode server.

## 6. Tahapan eksekusi dan verifikasi

Setiap tahap diverifikasi dengan `npm run build`, `npm run uji:lokal`, dan
`npm run uji:api` sebelum lanjut.

1. **Tahap A, data**: `rekapPendapatanJasa`, baris dan rekap buku barang, CSV
   barang. Uji: nilai barang tidak pernah memuat jasa, jasa 100 persen.
2. **Tahap B, tab Mekanik**: rekap pendapatan jasa menggantikan rekap komisi;
   keterangan tarif sebagai kebijakan potongan lapak.
3. **Tahap C, tab Transaksi**: Kasir / Nota menjadi buku barang; Laporan Harian
   tetap lengkap.
4. **Tahap D, dokumen**: `README.md` dan README modul terkait diperbarui.

## 7. Risiko yang tercatat

1. Nota jasa saja tidak lagi terlihat di buku barang, sehingga pemilik harus
   membuka Laporan Harian untuk melihatnya.
2. Jasa 100 persen milik mekanik menghapus perhitungan komisi persen; bila
   kebijakan lapak diberlakukan, perlu kolom baru dan rekap yang menyesuaikan.
3. Uang fisik diterima pemilik toko lebih dulu; belum ada pencatatan
   "kewajiban kepada mekanik" (hutang jasa) maupun bukti setor ke mekanik.
4. Barang diambil mekanik sebelum BAYAR tidak tercatat sebagai apa pun, jadi
   stok bisa tampak penuh padahal barang sudah dipakai; risiko ini diterima
   sesuai keputusan nomor 4.
5. Tab Servis dibiarkan apa adanya, sehingga masih ada tombol "Kirim ke Kasir"
   yang hanya mengirim mekanik dan nominal jasa; alur itu belum selaras dengan
   laporan barang dari mekanik.
6. Belum ada pembatalan nota, retur barang, maupun koreksi laporan harian.

## 8. Status pelaksanaan di working tree

| Tahap | Isi | Bukti |
| --- | --- | --- |
| A | Data: `rekapPendapatanJasa`/`totalPendapatanJasa` menggantikan `rekapKomisi`, `barisPenjualanBarang`/`rekapBarangHarian`/`teksCsvPenjualanBarang`, `barisCetakNota` dihapus | `npm run build` lulus |
| B | Tab Mekanik: sub-tab `PENDAPATAN JASA`, kolom Tarif, Nota Servis, Total Jasa, Pendapatan Jasa | `uji/lokal` skenario 58 dan 59 |
| C | Tab Transaksi: `KASIR / NOTA` menjadi buku barang toko (tanpa jasa, tanpa mekanik) plus tombol `Unduh CSV Barang`; `LAPORAN HARIAN` tetap lengkap | `uji/lokal` skenario 54 sampai 57 |
| D | `README.md`, `src/components/board/tabelbase/README.md`, dokumen ini | diperiksa manual |

Yang belum dikerjakan: potongan sewa lapak dan pencatatan kewajiban toko
kepada mekanik.

Tab Servis sudah dirancang terpisah sebagai **motor menginap** (perbaikan
besar seperti turun mesin) dengan hitungan personal; lihat
`docs/rencana-servis-motor-menginap.md`.
