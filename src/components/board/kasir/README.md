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
- `kasir.utils.ts` — perhitungan subtotal/total dan penyusun teks nota.

Data (`mekanikKasirContoh`, `kolomTransaksiKasir`, `aksiKasir`,
`tombolKeypadKasir`, `PAJAK_KASIR`) ada di `src/data/kasir.ts` dan dirender
dengan `.map()`. Ikon aksi diambil lewat pintu ikon.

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
| Nama bengkel dan kalimat penutup nota ditulis di dalam `kasir.utils.ts` | dipusatkan di `IDENTITAS_NOTA` (`src/data/kasir.ts`), satu-satunya sumber teks nota |
| Tarif pajak 11% dan diskon per item tertanam di rumus | dihapus seluruhnya karena bengkel motor bebas pajak; rumus kini harga x jumlah |
| Tipe `ItemKatalogKasir` menyisakan konsep katalog yang sudah tidak ada | diganti `BarisKasir` |
| `satuanDariBeranda` dan `selBeranda` hanya dipakai internal tetapi ikut diekspor di pintu data | dijadikan fungsi privat modul data |
| `katalogKasirContoh` (data sparepart contoh) | sudah dihapus pada tahap sebelumnya dan tidak dirujuk lagi |

Kasir juga tidak pernah menulis balik ke data lain: setelah transaksi
dibayar, stok di Beranda dan simpanan `bengkel.stok-barang.v1` tidak
berubah, karena tagihan hanya hidup di state `App.tsx`
(`keranjangKasir`). Nilai sel Beranda (`ItemKasir.cells`) disalin saat nama
diklik, sehingga baris kasir memakai harga dan stok pada saat itu walau
Beranda diterbitkan ulang di tengah transaksi.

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

## Batas tahap ini

Nama mekanik masih data contoh untuk pratinjau tata letak, dan harga
mengikuti data Beranda. Nota belum bernomor dan belum disimpan sebagai
riwayat (tahap 4), serta belum masuk ke Pembukuan (tahap 5). Panel ini sudah memotong stok Beranda dan menyimpannya ke memori browser,
tetapi belum menulis ke Pembukuan, belum
mencetak ke printer thermal sungguhan, dan belum menyimpan transaksi ke
mana pun. Penyambungan data dan penyimpanan dikerjakan bertahap berikutnya.
