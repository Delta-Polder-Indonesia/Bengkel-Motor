# Rencana: Servis Motor Menginap dan Panel Notifikasi

Status: **sudah dikerjakan di working tree**, belum di-commit. Angka hitungan
masih dugaan umum karena pemilik bengkel belum melakukan survei lapangan.

## 1. Keputusan pemilik bengkel

1. Tab Servis dipakai untuk perbaikan besar yang motornya menginap di toko,
   misalnya turun mesin.
2. Servis bersifat **personal**: itu jasa servis motor menginap, bukan
   penjualan barang toko.
3. Panel Notifikasi (ikon lonceng) belum punya konten. Isinya harus daftar
   nama motor yang masih dalam pekerjaan, dan nama itu tetap ada selama motor
   belum dinyatakan selesai keluar dari toko. Tanda pada ikon lonceng tetap
   ada.
4. Hitungan bayar lapak belum diketahui. Pemilik akan survei lapangan dulu,
   lalu memodifikasi angka dan aturannya berdasarkan data.

## 2. Hitungan yang dipakai sekarang (dugaan umum)

Ini yang paling sering dipakai bengkel kecil, dan sengaja dibuat sederhana
supaya mudah diubah setelah survei:

| Hal | Keputusan sementara | Tempat mengubah |
| --- | --- | --- |
| Jasa servis menginap | 100 persen milik mekanik yang mengerjakan | `rekapJasaMenginap()` di `src/data/servis.ts` |
| Potongan sewa lapak | 0 persen, kolomnya sudah ada tetapi belum berlaku | `POTONGAN_LAPAK_PERSEN` di `src/data/servis.ts` |
| Nilai sparepart | Milik toko, dicatat di Kasir saat pelanggan membayar | alur Kasir yang sudah ada |
| Stok | Tidak dipotong oleh tab Servis | tidak ada penulisan stok di modul Servis |
| Nota | Tab Servis tidak menulis nota | tidak ada penulisan nota di modul Servis |
| Tanggal pendapatan jasa | Tanggal motor keluar (`selesaiPada`) | `selesaikanAntrian()` dan `rekapJasaMenginap()` |

Contoh: motor turun mesin, jasa Rp 300.000, pelanggan juga membeli sparepart
Rp 250.000. Toko mencatat barang Rp 250.000 di buku penjualan saat BAYAR;
mekanik mencatat jasa Rp 300.000 di rekap JASA MENGINAP pada tanggal motor
keluar. Satu kuitansi, dua catatan pemilik.

## 3. Alur yang berlaku

1. Pemilik membuka Tambah produk, tab Servis, bagian `MOTOR MASUK`, lalu
   mengisi nomor polisi, tipe motor, pekerjaan, mekanik yang memegang, dan
   jasa servis. Status awal `Menunggu`.
2. Saat pengerjaan dimulai, status dinaikkan menjadi `Dikerjakan`.
3. Selama motor di toko, namanya tampil di bagian `MOTOR DI TOKO` dan di
   panel Notifikasi, dengan lencana jumlah pada ikon lonceng.
4. Setelah pekerjaan selesai dan motor keluar, tekan `Selesai & Keluar`
   (dari tab Servis atau langsung dari Notifikasi). Waktu keluar disimpan.
5. Jasa servis motor itu masuk rekap `JASA MENGINAP` pada tanggal keluar.

## 4. Perubahan yang dikerjakan

| Berkas | Isi |
| --- | --- |
| `src/data/servis.ts` | `selesaiPada`, `selesaikanAntrian()`, `motorDiToko()`, `jumlahMotorDiToko()`, `lamaMenginapHari()`, `rekapJasaMenginap()`, `totalJasaMenginap()`, `POTONGAN_LAPAK_PERSEN`, pembantu tanggal dan jam (`tanggalDariIso`, `jamDariIso`, `formatTanggalServis`) |
| `src/data/servisStorage.ts` | Membaca `selesaiPada` dari simpanan versi 1 tanpa migrasi |
| `src/data/tabelbase.ts` | Menu samping Servis menjadi `MOTOR MASUK`, `MOTOR DI TOKO`, `SELESAI & KELUAR`, `JASA MENGINAP` |
| `src/components/board/tabelbase/servis/ServisPanel.tsx` | Empat bagian di atas, tabel motor dengan jam masuk dan jam keluar, rekap jasa per mekanik dengan baris Jumlah total |
| `src/components/board/notifikasi/` | `NotifikasiPanel.tsx` dan CSS Module-nya: daftar motor di toko, ringkasan jasa menunggu, tombol `Selesai & Keluar` dan `Buka Tab Servis` |
| `src/components/layout/Sidebar.tsx` | Lencana jumlah motor pada ikon Notifikasi, titik notifikasi tetap ada |
| `src/components/board/tabelbase/TabelbasePanel.tsx` | `permintaanTab` sekali pakai untuk membuka tab Servis dari Notifikasi |
| `src/App.tsx` | Panel Notifikasi, `daftarMotorDiToko`, `selesaikanMotorServis()`, `bukaTabServis()` |
| `uji/lokal.mjs` | Skenario data dan UI untuk motor masuk, lencana notifikasi, motor keluar, dan rekap jasa menginap |

Tombol `Kirim ke Kasir` yang lama tidak lagi ditampilkan karena jasa menginap
bersifat personal. Jalur datanya (`kirimanDariAntrian`, `onKirimKeKasir`,
`kirimanServis` di `App.tsx`) dibiarkan utuh sebagai cadangan.

## 5. Pertanyaan untuk survei lapangan

1. Sewa lapak: nominal per bulan, per motor, atau persentase jasa?
2. Kalau persentase, dihitung dari jasa saja atau jasa ditambah barang?
3. Uang jasa diterima mekanik langsung dari pelanggan, atau lewat pemilik
   lalu mekanik menyetor?
4. Apakah pelanggan membayar jasa dan sparepart sekaligus, atau terpisah?
5. Apakah bengkel menalangi sparepart lebih dulu saat motor menginap?
6. Perlu bukti setor atau kuitansi tanda terima jasa?

Setelah ada jawaban, perubahan yang paling mungkin hanya di
`POTONGAN_LAPAK_PERSEN` atau penggantian fungsi rekap di `src/data/servis.ts`,
ditambah pencatatan setoran bila diperlukan.

## 6. Risiko yang tercatat

1. Angka hitungan masih dugaan, bukan hasil survei; jangan dipakai sebagai
   patokan pembayaran nyata sebelum dicek pemilik.
2. Jasa menginap belum digabung ke rekap `PENDAPATAN JASA` pada tab Mekanik
   (yang membaca nota Kasir). Keduanya masih dua catatan terpisah, sesuai
   sifat personal modul Servis.
3. Belum ada pencatatan sparepart di dalam catatan motor menginap; sparepart
   tetap lewat Kasir sehingga motor yang barangnya diambil lebih dulu belum
   terlihat di stok.
4. Belum ada pembatalan motor masuk, riwayat perubahan status, atau cetak
   kuitansi servis menginap.
