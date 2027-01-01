# Panel Kasir (POS)

Halaman transaksi penjualan di meja kasir: daftar barang yang dibeli,
kalkulator kembalian tunai, dan ringkasan pembayaran.

## Berkas

- `KasirPanel.tsx` — pemilik state transaksi (keranjang, tunai, mekanik,
  jasa servis), pintasan papan ketik, dan ketiga modal (ubah qty, nota,
  informasi).
- `KasirTagihan.tsx` — tabel barang yang dibeli beserta input cepat
  sparepart (F1).
- `KasirKalkulator.tsx` — total tagihan, input tunai, aksi cepat, dan
  keypad angka.
- `KasirFooter.tsx` — ringkasan item/qty, pilihan mekanik, biaya jasa
  servis, subtotal, total, dan tombol Bayar (F12).
- `KasirModal.tsx` — jendela modal bersama untuk ketiga dialog di atas.
- `kasir.utils.ts` — perhitungan pajak/subtotal/total dan penyusun teks nota.

Data contoh (`katalogKasirContoh`, `mekanikKasirContoh`, `kolomTagihanKasir`,
`aksiKasir`, `tombolKeypadKasir`, `PAJAK_KASIR`) ada di `src/data/kasir.ts`
dan dirender dengan `.map()`. Ikon aksi diambil lewat pintu ikon.

## Perilaku

1. Memilih sparepart pada dropdown langsung menambahkannya ke tagihan;
   memilih barang yang sama menambah qty baris tersebut.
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

Katalog, harga, dan nama mekanik masih data contoh untuk pratinjau tata
letak. Panel ini belum membaca master Stok Barang (sehingga stok tidak
berkurang setelah bayar), belum menulis ke Pembukuan atau Beranda, belum
mencetak ke printer thermal sungguhan, dan belum menyimpan transaksi ke
mana pun. Penyambungan data dan penyimpanan dikerjakan bertahap berikutnya.
