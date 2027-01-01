# Panel Kasir (POS)

Halaman transaksi penjualan di meja kasir: daftar barang yang dibeli,
kalkulator kembalian tunai, dan ringkasan pembayaran.

## Berkas

- `KasirPanel.tsx` — pemilik state transaksi (keranjang, tunai, mekanik,
  jasa servis), pintasan papan ketik, dan ketiga modal (ubah qty, nota,
  informasi).
- `KasirTagihan.tsx` — tabel barang yang dibeli (tanpa input pencarian;
  barang masuk dari Beranda).
- `KasirKalkulator.tsx` — total tagihan, input tunai, aksi cepat, dan
  keypad angka.
- `KasirFooter.tsx` — ringkasan item/qty, pilihan mekanik, biaya jasa
  servis, subtotal, total, dan tombol Bayar (F12).
- `KasirModal.tsx` — jendela modal bersama untuk ketiga dialog di atas.
- `kasir.utils.ts` — perhitungan pajak/subtotal/total dan penyusun teks nota.

Data (`mekanikKasirContoh`, `kolomTransaksiKasir`, `aksiKasir`,
`tombolKeypadKasir`, `PAJAK_KASIR`) ada di `src/data/kasir.ts` dan dirender
dengan `.map()`. Ikon aksi diambil lewat pintu ikon.

Kolom tabel kasir **mengikuti skema kolom Beranda** (`kolomBeranda` dari
`App.tsx`): judul, urutan, lebar proporsional, dan kolom tambahan pengguna
sama persis dengan tabel Beranda, lalu ditambah empat kolom transaksi di
ujung kanan: Qty, Satuan, Disc%, dan Subtotal+Tax. Nilai sel tiap baris
disimpan di `ItemKasir.cells` (id kolom Beranda), jadi menambah kolom di
tabel Stok Barang otomatis muncul juga di kasir.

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
   dialog qty dan diskon item.
3. Kolom **Subtotal+Tax** memakai `PAJAK_KASIR` (PPN 11%) dan diskon item.
   Biaya jasa servis ditambahkan setelah pajak ke total tagihan.
4. Kalkulator: input tunai manual atau lewat keypad, **UANG PAS** mengisi
   tunai sebesar total, **C** mengosongkan tunai. Selisih positif tampil
   sebagai KEMBALIAN, selisih negatif sebagai KURANG BAYAR.
5. **BAYAR (F12)** menolak bila belum ada barang/jasa atau tunai kurang,
   lalu menampilkan nota LUNAS yang tombolnya mengosongkan transaksi.
6. **PRINT NOTA** menampilkan pratinjau estimasi tanpa mengubah transaksi.
7. **RESET** dan **Transaksi Baru** mengembalikan keranjang, tunai, jasa
   servis, dan mekanik ke keadaan awal.

## Batas tahap ini

Nama mekanik masih data contoh untuk pratinjau tata letak, dan harga
mengikuti data Beranda. Panel ini belum membaca master Stok Barang (sehingga stok tidak
berkurang setelah bayar), belum menulis ke Pembukuan, belum
mencetak ke printer thermal sungguhan, dan belum menyimpan transaksi ke
mana pun. Penyambungan data dan penyimpanan dikerjakan bertahap berikutnya.
