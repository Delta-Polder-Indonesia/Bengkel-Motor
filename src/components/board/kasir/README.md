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

### Asal judul kolom (kenapa ada yang berbeda dari Beranda)

| Kolom | Sumber judul |
| --- | --- |
| No, Kode Part, Nama Sparepart, Merk, Tipe Motor, Kategori, Stok, Harga Jual, Rak | `SKEMA_STOK` di `src/data/stock.ts`, dipakai bersama oleh tabel atas Stok Barang dan Beranda lewat `KOLOM_BERANDA_AWAL` |
| kolom tambahan buatan pengguna | skema Beranda yang diterbitkan (`berandaColumns` dari `App.tsx`) |
| Jumlah, Satuan, Diskon (%), Subtotal + Pajak | `kolomTransaksiKasir` di `src/data/kasir.ts` |

Sembilan kolom pertama **tidak pernah ditulis ulang** di modul kasir: judulnya
dibaca dari prop `kolomBeranda`, jadi tidak mungkin melenceng dari Beranda.
Empat kolom terakhir memang khusus kasir (tidak ada di Beranda karena bukan
data stok) dan diletakkan di ujung kanan. Nilai sel tiap baris disimpan di
`ItemKasir.cells` (id kolom Beranda), sehingga kolom baru di tabel Stok
Barang otomatis ikut muncul di kasir.

Catatan riwayat: judul empat kolom itu sebelumnya memakai ejaan prototipe
HTML ("Qty", "Disc%", "Subtotal+Tax") sehingga terlihat berbeda gaya dengan
kolom Indonesia lain; sekarang diseragamkan menjadi "Jumlah", "Satuan",
"Diskon (%)", dan "Subtotal + Pajak".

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

## Audit data: tidak ada data template yang menimpa Beranda

Hasil audit modul kasir (data contoh bawaan dibersihkan):

| Temuan | Tindakan |
| --- | --- |
| `mekanikKasirContoh` menyalin nama mekanik dari master Tabelbase | dihapus; daftar mekanik dikirim `App.tsx` dari `mekanikMasterContoh` lewat prop `daftarMekanik`, jadi hanya ada satu sumber data |
| Nama bengkel dan kalimat penutup nota ditulis di dalam `kasir.utils.ts` | dipusatkan di `IDENTITAS_NOTA` (`src/data/kasir.ts`), satu-satunya sumber teks nota |
| Tarif pajak 11% tertanam di rumus | menjadi parameter `pajak` (default `PAJAK_KASIR`, diberi catatan sementara) supaya nanti diisi dari pengaturan pajak tanpa mengubah rumus |
| Tipe `ItemKatalogKasir` menyisakan konsep katalog yang sudah tidak ada | diganti `BarisKasir` |
| `satuanDariBeranda` dan `selBeranda` hanya dipakai internal tetapi ikut diekspor di pintu data | dijadikan fungsi privat modul data |
| `katalogKasirContoh` (data sparepart contoh) | sudah dihapus pada tahap sebelumnya dan tidak dirujuk lagi |

Kasir juga tidak pernah menulis balik ke data lain: setelah transaksi
dibayar, stok di Beranda dan simpanan `bengkel.stok-barang.v1` tidak
berubah, karena tagihan hanya hidup di state `App.tsx`
(`keranjangKasir`). Nilai sel Beranda (`ItemKasir.cells`) disalin saat nama
diklik, sehingga baris kasir memakai harga dan stok pada saat itu walau
Beranda diterbitkan ulang di tengah transaksi.

## Batas tahap ini

Nama mekanik masih data contoh untuk pratinjau tata letak, dan harga
mengikuti data Beranda. Panel ini belum membaca master Stok Barang (sehingga stok tidak
berkurang setelah bayar), belum menulis ke Pembukuan, belum
mencetak ke printer thermal sungguhan, dan belum menyimpan transaksi ke
mana pun. Penyambungan data dan penyimpanan dikerjakan bertahap berikutnya.
