# Panel Kasir (POS)

Halaman transaksi penjualan di meja kasir: daftar barang yang dibeli,
kalkulator kembalian tunai, dan ringkasan pembayaran.

## Berkas

- `KasirPanel.tsx` — pemilik state transaksi (keranjang, tunai, mekanik,
  jasa servis), pintasan papan ketik, dan keempat modal (ubah qty, nota,
  riwayat nota harian, informasi).
- `KasirTagihan.tsx` — tabel barang yang dibeli (tanpa input pencarian;
  barang masuk dari Beranda).
- `KasirKalkulator.tsx` — total tagihan, input tunai, aksi cepat, dan
  keypad angka.
- `KasirFooter.tsx` — ringkasan item/qty, pilihan mekanik, biaya jasa
  servis, subtotal, total, dan tombol Bayar (F12).
- `KasirRiwayatNota.tsx` — isi jendela riwayat nota harian: filter tanggal,
  ringkasan hari itu, dan tombol Lihat/Cetak Ulang.
- `KasirModal.tsx` — jendela modal bersama untuk keempat dialog di atas.
- `kasir.utils.ts` — perhitungan subtotal/total serta penyusun teks nota
  dari keranjang (`buatStruk`) dan dari catatan tersimpan (`strukDariNota`).

Data (`kolomTransaksiKasir`, `aksiKasir`, `tombolKeypadKasir`,
`IDENTITAS_NOTA`) ada di `src/data/kasir.ts` dan dirender dengan `.map()`.
Aturan nota ada di `src/data/notaKasir.ts` dan penyimpanannya di
`src/data/notaStorage.ts`. Ikon aksi diambil lewat pintu ikon.

### Asal judul kolom (kenapa ada yang berbeda dari Beranda)

| Kolom | Sumber judul |
| --- | --- |
| No, Kode Part, Nama Sparepart, Merk, Tipe Motor, Kategori, Stok, Harga Jual, Rak | `SKEMA_STOK` di `src/data/stock.ts`, dipakai bersama oleh tabel atas Stok Barang dan Beranda lewat `KOLOM_BERANDA_AWAL` |
| kolom tambahan buatan pengguna | skema Beranda yang diterbitkan (`berandaColumns` dari `App.tsx`) |
| Jumlah | `kolomTransaksiKasir` di `src/data/kasir.ts` |

Sembilan kolom pertama **tidak pernah ditulis ulang** di modul kasir: judulnya
dibaca dari prop `kolomBeranda`, jadi tidak mungkin melenceng dari Beranda.
Satu kolom terakhir (Jumlah) memang khusus kasir karena Beranda hanya berisi
data stok, bukan jumlah beli. Nilai sel tiap baris disimpan di
`ItemKasir.cells` (id kolom Beranda), sehingga kolom baru di tabel Stok
Barang otomatis ikut muncul di kasir.

Bengkel motor ini **bebas pajak**, jadi tidak ada kolom Satuan, Diskon (%),
maupun Subtotal + Pajak di tabel kasir: rincian uang cukup tampil di
kalkulator (total tagihan) dan pada nota. Fitur diskon per item dan pajak
ikut dihapus dari data, rumus, dan dialog ubah jumlah agar tidak ada sisa
perhitungan yang tidak terpakai.

Daftar tagihan dimiliki `App.tsx` (`keranjangKasir`), bukan panel kasir,
supaya klik nama barang di Beranda langsung masuk ke tabel kasir walaupun
halaman Kasir belum dibuka. Pemetaan baris Beranda menjadi baris tagihan
ada di `itemKasirDariBeranda()` (`src/data/kasir.ts`): kode, nama,
kategori, dan harga diambil dari Beranda, sedangkan satuan dibaca dari teks
stok (mis. "8 pcs" menjadi pcs).

## Perilaku

1. Barang masuk ke tagihan dengan **mengklik nama barang di Beranda**.
   Setiap klik memunculkan notifikasi singkat di Beranda, lencana jumlah di
   menu Kasir bertambah, dan mengklik nama yang sama lagi menambah qty baris
   tersebut.
2. Klik baris memilih item, klik dua kali atau tombol **EDIT QTY** membuka
   dialog jumlah barang.
3. Subtotal baris = harga jual x jumlah beli (tanpa pajak dan tanpa diskon).
   Biaya jasa servis ditambahkan ke total tagihan.
4. Kalkulator: input tunai manual atau lewat keypad, **UANG PAS** mengisi
   tunai sebesar total, **C** mengosongkan tunai. Selisih positif tampil
   sebagai KEMBALIAN, selisih negatif sebagai KURANG BAYAR.
5. **BAYAR (F12)** menolak bila belum ada barang/jasa atau tunai kurang,
   lalu menampilkan nota LUNAS yang tombolnya mengosongkan transaksi.
6. **PRINT NOTA** menampilkan pratinjau estimasi tanpa mengubah transaksi.
7. **RESET** dan **Transaksi Baru** mengembalikan keranjang, tunai, jasa
   servis, dan mekanik ke keadaan awal.

## Audit data: tidak ada data template yang menimpa Beranda

Hasil audit modul kasir (data contoh bawaan dibersihkan):

| Temuan | Tindakan |
| --- | --- |
| `mekanikKasirContoh` menyalin nama mekanik dari master Tabelbase | dihapus; daftar mekanik dikirim `App.tsx` dari `mekanikMasterContoh` lewat prop `daftarMekanik`, jadi hanya ada satu sumber data |
| Nama bengkel dan kalimat penutup nota ditulis di dalam `kasir.utils.ts` | nama bawaan dipusatkan di `IDENTITAS_NOTA` (`src/data/kasir.ts`), sedangkan nama, alamat, dan kontak yang dipakai struk diambil dari profil bengkel di tab Sistem |
| Ukuran kertas nota ditentukan di komponen | `lebarKertas()` di `src/data/sistem.ts` mengisi variabel CSS `--lebar-nota` yang dipakai aturan `@media print` pada pratinjau nota (58 mm atau 80 mm) |
| Tarif pajak 11% dan diskon per item tertanam di rumus | dihapus seluruhnya karena bengkel motor bebas pajak; rumus kini harga x jumlah |
| Tipe `ItemKatalogKasir` menyisakan konsep katalog yang sudah tidak ada | diganti `BarisKasir` |
| `satuanDariBeranda` dan `selBeranda` hanya dipakai internal tetapi ikut diekspor di pintu data | dijadikan fungsi privat modul data |
| `katalogKasirContoh` (data sparepart contoh) | sudah dihapus pada tahap sebelumnya dan tidak dirujuk lagi |

Kasir hanya menulis dua hal saat BAYAR berhasil: stok (`bengkel.stok-barang.v1`)
dan nota (`bengkel.transaksi.v1`), keduanya lewat `App.tsx`. Pembukuan dan
Arsip penjualan belum disentuh. Nilai sel Beranda (`ItemKasir.cells`)
disalin saat nama diklik, sehingga baris kasir memakai harga dan stok pada
saat itu walau Beranda diterbitkan ulang di tengah transaksi.

## Stok: potong saat lunas, bukan saat masuk keranjang

Aturan stok ada di `src/data/kasirStok.ts` (fungsi murni, tanpa efek samping):
`petaStokBeranda()` menyiapkan stok aktif per kode part, `cekStok()`
memvalidasi jumlah, dan `kurangiStok()` menghasilkan daftar part baru dengan
stok terpotong. `App.tsx` tetap pemilik tunggal stok (`stockBarang`), dengan
Beranda (`dataBeranda`) dan keadaan terbit (`partsTerbit`) selalu dipetakan
ulang dari master tersebut.

1. **Validasi saat menambah dan mengubah jumlah.** Klik nama barang di
   Beranda dan dialog "Ubah Jumlah Barang" ditolak bila total baris melebihi
   stok aktif Beranda, dengan pesan seperti "Stok Aki Kering GTZ5S MF
   tinggal 8. Jumlah 9 melebihi stok yang tersedia."
2. **Potong stok hanya saat BAYAR berhasil.** `KasirPanel` memvalidasi ulang
   seluruh baris, menyusun teks nota, lalu memanggil `onBayarSukses` satu
   kali. App memotong stok master, memetakan ulang Beranda, menurunkan
   `partsTerbit` (agar tombol Batal di Tabelbase tidak menghidupkan stok
   terjual), dan menulis `bengkel.stok-barang.v1` pada saat yang sama.
3. **Tidak ada potongan ganda.** Setelah lunas, keranjang langsung
   dikosongkan dan transaksi dikunci; BAYAR berikutnya berbunyi "Belum ada
   barang yang dibeli". Menutup nota LUNAS atau menekan Transaksi Baru
   mengakhiri transaksi tanpa menyentuh stok lagi.
4. **Reset sebelum bayar tidak mengubah stok.** Tombol RESET, Hapus Item, dan
   perubahan jumlah hanya menyentuh keranjang dan kas.
5. **Reload mempertahankan stok terbaru.** Karena stok terpotong dan
   simpanan browser ditulis dalam satu langkah, memuat ulang halaman
   menampilkan angka yang sudah terpotong sekali, bukan dua kali.

## Nota: nomor harian, riwayat, dan cetak ulang

Semua aturan nota ada di dua modul data, bukan di komponen:

- `src/data/notaKasir.ts` — bentuk catatan (`NotaKasir`), nomor
  `TRX-YYYYMMDD-0001`, `buatNota()`, `tambahNota()`, dan filter harian.
- `src/data/notaStorage.ts` — simpanan browser pada kunci tersendiri,
  `bengkel.transaksi.v1`, terpisah dari `bengkel.stok-barang.v1`.

1. **Nomor berurutan per hari.** Urutan diambil dari nomor tertinggi yang
   sudah tersimpan pada tanggal itu, lalu ditambah satu, sehingga dua
   transaksi beruntun menjadi `TRX-20270101-0001` dan `TRX-20270101-0002`.
2. **Isi yang disimpan.** Nomor, tanggal lokal, waktu ISO, daftar item
   (kode, nama, satuan, harga, qty, subtotal), mekanik, jasa servis,
   subtotal, total, tunai, kembalian, dan status LUNAS.
3. **Sekali catat.** `tambahNota()` menolak nomor yang sudah ada, jadi
   BAYAR berulang untuk transaksi yang sama tidak membuat catatan kedua.
4. **Riwayat nota harian.** Tombol **RIWAYAT NOTA HARIAN** di kalkulator
   membuka daftar nota dengan filter tanggal, ringkasan nota/qty/uang hari
   itu, serta tombol **Lihat** dan **Cetak Ulang**.
5. **Cetak ulang aman.** Struk dibangun ulang dari catatan tersimpan lewat
   `strukDariNota()`, jadi angkanya sama dengan struk saat lunas; fungsi itu
   hanya membaca, tidak memotong stok, tidak menyentuh keranjang, dan tidak
   menambah catatan.

## Kas masuk Pembukuan dan Arsip penjualan

Nota yang lunas juga menulis ke dua tempat lain, tetap lewat satu titik di
`App.tsx` (`selesaikanPembayaran`):

- `src/data/kasirPembukuan.ts` — pemetaan murni `NotaKasir` menjadi
  `KasMasuk` dan `ArsipTransaksi`, plus `gabungKasMasuk`/`gabungArsip`.
- `src/data/pembukuanStorage.ts` — kunci `bengkel.pembukuan.v1`, terpisah
  dari stok dan riwayat nota.

1. **Idempoten per nomor nota.** Kas masuk memakai id `<nomor>#part` dan
   `<nomor>#jasa`; arsip memakai `<nomor>` nota. Penggabungan menolak id
   yang sudah ada, jadi BAYAR berulang atau cetak ulang tidak menambah
   baris.
2. **Kategori dipisah.** Barang dan jasa servis menjadi dua baris kas masuk
   (`Sparepart` dan `Jasa Servis`); transaksi barang saja tetap satu baris
   karena baris jasa hanya dibuat bila biaya jasa lebih dari nol.
3. **Arsip penjualan.** Satu baris per nota berisi nomor nota, tanggal dan
   jam, ringkasan barang, qty, mekanik, kategori, dan total. Kolom unit
   diisi tanda kosong karena Kasir belum mencatat nomor polisi.
4. **Tampilan.** Bagian "Kas Masuk Kasir" pada Pembukuan sudah dihapus,
   jadi halaman itu hanya berisi tabel servis per mekanik. Kas masuk tetap
   ditulis ke `bengkel.pembukuan.v1` dan dibaca API lewat view `v_kas_masuk`;
   Arsip penjualan tetap menggabungkan entri kasir dengan data arsip yang ada
   dan membuka bulan berjalan agar transaksi baru langsung terlihat.
5. **Hanya membaca.** Cetak ulang, filter tanggal, Batal, dan Reset tidak
   memanggil pemetaan ini karena hanya `selesaikanPembayaran` yang menulis
   Pembukuan dan Arsip.

## Batas tahap ini

Pilihan Nama Mekanik di footer diambil dari modul Mekanik (`namaMekanikHadir`
pada `src/data/servisMekanik.ts`): hanya mekanik berstatus Aktif yang sudah
absen dengan status Hadir pada tanggal hari ini. Absensi itu sama dengan yang
dicatat di halaman Pembukuan, jadi tidak ada dua daftar kehadiran. Mekanik
yang dikirim tab Servis tetapi belum absen tidak dipilihkan otomatis; kasir
diminta memilih mekanik yang hadir agar servisnya masuk ke tabel mekanik yang
benar. Harga mengikuti data Beranda. Nota sudah bernomor, punya riwayat harian, dan
tercatat sebagai kas masuk Pembukuan serta Arsip penjualan. Yang belum ada:
cetak ke printer thermal sungguhan, laporan/ekspor, pembatalan nota, dan
backend. Seluruh riwayat hidup di browser pengguna, sehingga menghapus data
situs menghilangkan riwayatnya.
