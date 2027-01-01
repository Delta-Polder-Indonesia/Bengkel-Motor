# Tabelbase — Catatan Panel

> Navigasi **Tabelbase** memuat `ArsipPenjualanPanel` dari referensi HTML.
> Navigasi **Tambah Produk** tetap memuat `TabelbasePanel` existing. Kedua nav
> memiliki konten yang berbeda; ekspor lama existing tetap tersedia melalui re-export.

Catatan ini menjelaskan panel Tabelbase sebagai template antarmuka bengkel
yang dirancang untuk penggunaan **offline**. Seluruh data yang ditampilkan
masih berupa **data contoh**, bukan data bengkel nyata.

## Tab Mekanik (aktif)

Tab Mekanik tidak lagi memakai dua tabel contoh. Saat tab ini dipilih,
`TabelbasePanel` merender `mekanik/MekanikPanel.tsx`; tab Servis,
Transaksi, Stok Barang, dan Sistem tetap memakai `TabelbaseWorkspace` tanpa
perubahan. Navbar tab diambil dari `tabelbase.tabs.ts` supaya kedua
komponen memakai daftar yang sama.

Bagian di sidebar Mekanik:

| Bagian | Isi |
| --- | --- |
| `DATA MEKANIK` | Formulir tambah/ubah mekanik (nama, spesialisasi, no. HP, status Aktif atau Cuti, tarif komisi persen atau nominal) dan tabel daftar mekanik dengan tombol Ubah, Cutikan/Aktifkan, dan Hapus |
| `ABSENSI & SHIFT` | Filter tanggal, ringkasan hadir/izin/belum tercatat, serta pencatatan shift Pagi/Siang/Malam dan kehadiran Hadir/Izin per mekanik |
| `PENDAPATAN JASA` | Rekap pendapatan jasa per mekanik (tarif sebagai kebijakan lapak, jumlah nota servis, total jasa, pendapatan jasa penuh) dengan filter tanggal; hanya membaca |
| `SPESIALISASI` | Ringkasan jumlah mekanik per spesialisasi beserta status aktif dan cuti |

Aturan yang berlaku:

1. **Satu sumber data.** Daftar mekanik dan absensi disimpan di
   `src/data/mekanik.ts` (tipe + fungsi murni) dan
   `src/data/mekanikStorage.ts` (kunci `bengkel.mekanik.v1`). `App.tsx`
   memegang state-nya, menulis ke memori browser setiap perubahan, dan
   mengirim nama mekanik Aktif ke dropdown footer Kasir.
2. **Pendapatan jasa hanya dihitung.** `rekapPendapatanJasa()` membaca
   riwayat nota LUNAS yang punya jasa servis: seluruh biaya jasa menjadi
   pendapatan mekanik yang mengerjakannya (100 persen), sedangkan nilai barang
   tidak pernah masuk ke sini karena milik toko. Kolom tarif hanya kebijakan
   potongan lapak yang belum berlaku. Tidak ada penulisan ke nota, stok, kas
   masuk, maupun Arsip penjualan.
3. **Mekanik dengan riwayat nota tidak bisa dihapus.** Tombol Hapus
   menolak dan menyarankan mengubah status menjadi Cuti agar pendapatan jasa
   lama tetap terbaca.
4. **Absensi idempoten per tanggal.** Kunci barisnya `<tanggal>#<mekanikId>`,
   jadi mencatat ulang pada hari yang sama hanya memperbarui baris itu.

## Tab Servis (aktif)

Tab Servis dirender oleh `servis/ServisPanel.tsx` dan khusus mencatat **motor
menginap**: perbaikan besar seperti turun mesin yang motornya ditinggal di
toko. Tab Mekanik, Transaksi, Stok Barang, dan Sistem tidak berubah. Navbar
tab tetap memakai `tabelbase.tabs.ts`.

| Bagian | Isi |
| --- | --- |
| `MOTOR MASUK` | Formulir tambah/ubah motor (no. polisi, tipe motor, pekerjaan, mekanik dari daftar aktif, jasa servis) dan tabel semua motor dengan pilihan status Menunggu, Dikerjakan, Selesai, tombol `Mulai Kerjakan`/`Selesai & Keluar`, `Ubah`, dan `Hapus` |
| `MOTOR DI TOKO` | Daftar motor yang belum keluar, sama dengan isi panel Notifikasi |
| `SELESAI & KELUAR` | Riwayat motor yang sudah keluar beserta tanggal, jam keluar, dan jasa servisnya |
| `JASA MENGINAP` | Rekap jasa per mekanik untuk satu tanggal: motor selesai, total jasa, potongan lapak, pendapatan jasa, dan baris Jumlah total |

Aturan yang berlaku:

1. **Penyimpanan terpisah.** Data motor ada di `src/data/servis.ts`
   (tipe + fungsi murni) dan `src/data/servisStorage.ts` dengan kunci
   `bengkel.servis.v1`, berbeda dari stok, nota, Pembukuan, dan mekanik.
2. **Status berurutan.** `statusBerikutnya()` memindahkan Menunggu ke
   Dikerjakan lalu Selesai; status juga bisa dipilih langsung dari kolom
   status. `selesaikanAntrian()` mencatat `selesaiPada` sebagai tanggal
   pendapatan jasa. Waktu keluar dibuang lagi bila status dikembalikan.
3. **Jasa 100 persen milik mekanik.** `rekapJasaMenginap()` hanya menghitung
   motor berstatus Selesai dan memakai tanggal keluar. Potongan sewa lapak
   disiapkan lewat `POTONGAN_LAPAK_PERSEN` dan masih nol sampai pemilik
   punya angka hasil survei lapangan.
4. **Tanpa stok dan tanpa nota.** Sparepart tetap dicatat di Kasir karena
   nilai barang milik toko; tab Servis tidak memotong stok, tidak menulis
   nota, dan tidak membuat kas masuk. Tombol Kirim ke Kasir yang lama sudah
   tidak ditampilkan, tetapi jalur datanya (`kirimanDariAntrian`,
   `onKirimKeKasir`) dibiarkan utuh sebagai cadangan.
5. **Notifikasi membaca data yang sama.** Panel Notifikasi memakai
   `motorDiToko()` dari modul ini, sehingga satu motor hilang dari lonceng
   tepat setelah dinyatakan selesai.

## Panel Notifikasi (aktif)

Panel Notifikasi dirender oleh `board/notifikasi/NotifikasiPanel.tsx` dan
menggantikan panel contoh untuk nav `updates` pada sidebar utama.

1. **Isi.** Daftar motor yang masih dikerjakan di toko (kode, masuk, no.
   polisi, tipe motor, pekerjaan, mekanik, status, lama menginap, jasa) plus
   tombol `Selesai & Keluar` per baris dan tombol `Buka Tab Servis`.
2. **Lencana.** `Sidebar` menerima `jumlahNotifikasi` dari
   `jumlahMotorDiToko()`; lencana pada ikon lonceng tetap muncul dan
   berkurang saat motor keluar. Titik notifikasi tetap ada seperti semula.
3. **Satu pintu data.** Panel ini hanya membaca `antrianServis` di `App.tsx`
   dan menulis lewat `selesaikanAntrian()` + `penulisan.simpanServis()`,
   sama seperti tab Servis. Tidak ada stok, nota, atau kas yang ditulis.
4. **Pintasan tab.** `permintaanTab` di `TabelbasePanel` membuka main tab
   Servis sekali pakai (token) lalu dibersihkan lewat
   `onPermintaanTabDipakai`.

## Tab Transaksi (aktif)

Tab Transaksi dirender oleh `transaksi/TransaksiPanel.tsx` dan hanya membaca
riwayat nota Kasir; tidak ada stok, nota, kas masuk, atau arsip yang ditulis
dari halaman ini.

| Bagian | Isi |
| --- | --- |
| `KASIR / NOTA` | Buku penjualan barang milik toko: pemilih tanggal dan daftar nota yang berisi barang (nomor, jam, jumlah barang, nilai barang) beserta ringkasan nilai barang, tanpa jasa; nota jasa saja tidak tampil di sini |
| `LAPORAN HARIAN` | Rekap per tanggal pada satu bulan (jumlah nota, qty, penjualan barang, jasa servis, total) termasuk nota tanpa jasa, baris TOTAL, tombol `Unduh CSV` dan `Cetak Laporan` |
| `PENGELUARAN`, `PIUTANG` | Ditandai belum termasuk cakupan tahap ini |

Aturan yang berlaku:

1. **Perhitungan murni.** `src/data/laporan.ts` menyimpan `rekapHarian()`,
   `rekapBulanan()`, `totalBarisLaporan()`, `teksCsvLaporan()` untuk laporan
   harian lengkap, serta `barisPenjualanBarang()`, `rekapBarangHarian()`, dan
   `teksCsvPenjualanBarang()` untuk buku penjualan barang toko tanpa jasa;
   komponen hanya menampilkan hasilnya.
2. **Hanya nota LUNAS.** Baris dihitung dari `subtotal` (barang), `jasaServis`,
   `total`, dan jumlah qty per nota, sehingga angka selalu sama dengan Kasir.
3. **Ekspor sederhana.** CSV memakai pemisah titik koma dan baris TOTAL dengan
   nama berkas `laporan-penjualan-YYYY-MM.csv`; cetak memakai `window.print()`.

## Tab Sistem (aktif)

Tab Sistem dirender oleh `sistem/SistemPanel.tsx`. Sub-tab "Pengaturan Pajak"
sudah dihapus karena bengkel ini bebas pajak, sehingga tidak ada kata pajak
maupun PPN di antarmuka.

| Bagian | Isi |
| --- | --- |
| `PROFIL BENGKEL` | Formulir nama, alamat, kontak, tombol `Simpan Profil`, dan pratinjau kepala nota Kasir |
| `PRINTER NOTA` | Pilihan ukuran kertas 58 mm atau 80 mm yang langsung disimpan |
| `BACKUP DATA` | Daftar kunci penyimpanan demo dan `Reset Data Demo` dengan konfirmasi dua langkah |
| `AKSES USER` | Ditandai belum termasuk cakupan tahap ini |

Aturan yang berlaku:

1. **Penyimpanan terpisah.** `src/data/sistem.ts` memuat tipe dan fungsi murni,
   `src/data/sistemStorage.ts` memakai kunci `bengkel.sistem.v1`.
2. **Kepala nota dari profil.** `barisKepalaNota()` menyusun nama, alamat, dan
   kontak; nama dan kontak yang kosong tidak ikut dicetak. `kasir.utils.ts`
   memakai profil ini saat membuat struk baru, estimasi, dan cetak ulang.
3. **Lebar kertas lewat media print.** `lebarKertas()` mengisi variabel CSS
   `--lebar-nota` pada pratinjau nota, dan aturan `@media print` memakai lebar
   tersebut (58 mm atau 80 mm).
4. **Reset data demo tidak bisa dibatalkan.** Tombol pertama hanya membuka
   konfirmasi; tombol `Ya, Hapus Semua Data` menghapus semua kunci `bengkel.*`
   dan mengembalikan state aplikasi ke data contoh.

## Bagian panel

- **Arsip Tabelbase** memuat top bar, folder/kalender/filter, tabel penjualan,
  toolbar tengah, grafik bulanan, dan modal input transaksi.
- **Panel existing Tambah Produk** memuat tabel atas dan panel bawah untuk data
  mekanik, servis, stok, dan sistem. Tab Mekanik sudah memakai panel khusus
  (lihat bagian berikut); tab lain tetap seperti semula.
- **Tabel atas** adalah area review dan memakai skema kanonik
  `src/data/stock.ts`: No, Kode Part, Nama Sparepart, Merk, Tipe Motor,
  Kategori, Stok, Harga Jual, Rak. Seluruh field yang akan tampil di
  Beranda terlihat di sini, sehingga review dan halaman kasir tidak
  memakai pemetaan judul yang berbeda.
- **Panel bawah** adalah area kerja edit dengan daftar header yang sama
  persis seperti tabel atas: No, Kode Part, Nama Sparepart, Merk, Tipe
  Motor, Kategori, Stok, Harga Jual, Rak. Kolom **No** hanya nomor baris
  sehingga selnya read-only; empat kolom identitas (Kode Part, Nama
  Sparepart, Merk, Tipe Motor) judulnya dikunci berdasarkan identitas kolom
  (bukan teks judul) agar skema tidak berubah tak sengaja. Sel lain bebas diedit, baris bisa ditambah/dihapus,
  dan pengguna tetap dapat menambah serta menghapus kolom sendiri.
- **Pemetaan draft** memakai `indeksAreaKerja()` dari `src/data/stock.ts`,
  bukan urutan kolom di layar, sehingga mengedit kategori, stok, harga,
  maupun rak selalu masuk ke field yang benar pada tabel atas.
- **Baris kosong** pada panel bawah adalah area input untuk membuat draft
  barang baru. Draft baris kosong dikonsumsi oleh tombol **Tambah Stok**:
  draft valid masuk ke tabel atas, sedangkan draft tidak valid dibuang
  (perlu diketik ulang).
- **Tombol Simpan** membekukan nilai sel area kerja ke baris draft (tanpa
  menaikkan ke tabel atas), lalu menyimpan keadaan modul Stok Barang ke
  memori browser (`localStorage`, kunci `bengkel.stok-barang.v1`) sebagai
  penyimpanan demo: tabel atas, baris draft, skema kolom, dan tampilan
  Beranda terakhir. Saat halaman dimuat ulang, keadaan itu dipulihkan.
  Simpan tidak menerbitkan apa pun ke Beranda.
- **Draft bertahan saat pindah menu.** Nilai sel area kerja, baris draft,
  dan skema kolom disimpan di `App.tsx` (bukan di dalam panel), sehingga
  draft tidak hilang ketika pengguna membuka Beranda lalu kembali ke
  STOK BARANG tanpa menekan Simpan.
- **Tombol Batal** membuang semua perubahan yang belum diterbitkan: draft
  sel dan baris area kerja dikosongkan, lalu tabel atas langsung
  disinkronkan dengan data yang sedang tampil di Beranda (keadaan terakhir
  yang benar-benar diterbitkan, termasuk hasil Simpan). Batal tidak
  menyentuh isi Beranda; simpanan browser ikut diselaraskan agar reload
  tidak memunculkan kembali draft yang sudah dibatalkan.
- **Tombol Terapkan** pada tab **STOK BARANG** menerbitkan tabel atas ke
  content Beranda (halaman kasir) dengan daftar kolom yang sama persis
  (No + skema Stock Barang) beserta kolom tambahan buatan pengguna.
  Kolom "No" di Beranda adalah nomor baris, sama seperti tabel atas. Bila
  masih ada draft di area kerja, Terapkan **menolak** dan meminta Tambah
  Stok lebih dulu, sehingga draft tidak pernah melompat ke tabel atas atau
  Beranda tanpa direview. Pada tab lain tombol ini memberi pesan bahwa
  penerbitan hanya tersedia di tab STOK BARANG.
  Jasa servis tidak diterbitkan ke Beranda; publikasi jasa servis ke
  Pembukuan belum diimplementasikan.

## Alur interaksi yang dicatat

1. Pengguna memilih salah satu nama atau baris pada tabel atas.
2. Data baris tersebut muncul pada formulir panel bawah untuk diedit.
3. Tombol **Tambah Stok** pada tab **STOK BARANG** memindahkan seluruh draft
   (edit sel, baris kosong, kolom baru) ke tabel atas, lalu mengosongkan
   draft yang sudah dikonsumsi. Kedua tabel memakai daftar header yang sama,
   jadi tidak ada lagi pemetaan judul antara tabel atas dan bawah.
4. Tabel atas menjadi area review: hanya data di sini yang akan diterbitkan.
5. Tombol **Simpan** membekukan draft dan menyimpannya ke memori browser.
6. Tombol **Terapkan** meneruskan tabel atas beserta skemanya ke content
   Beranda, sehingga baris dan nilai di Beranda sama dengan tabel atas.
   Aksi ini menolak berjalan selama masih ada draft yang belum masuk tabel
   atas.
7. Tombol **Batal** mengosongkan draft area kerja dan mengembalikan tabel
   atas ke isi Beranda terakhir, jadi tabel atas dan Beranda kembali sama.

## Catatan implementasi dan mode offline

Panel dirancang untuk mode offline, bukan untuk bergantung pada internet.
Pada tahap saat ini, perubahan data masih disimpan sementara di state
komponen dan data contoh belum tersimpan ke file lokal.

Rencana berikutnya adalah data harian dapat diunduh langsung ke file lokal.
Fitur unduh file lokal **belum diimplementasikan** pada tahap ini.

Publikasi Stok Barang ke Beranda sudah memakai state bersama. Publikasi ke
Pembukuan tetap memerlukan state bersama. Tombol Terapkan pada template tidak
boleh dianggap sebagai publikasi nyata maupun unduhan file lokal.

## Rencana aplikasi PC offline

Panel ini kelak dapat dikembangkan menjadi aplikasi desktop PC offline.
Kasir dan pemilik toko dapat menggunakan aplikasi yang sama pada PC yang
berbeda melalui komunikasi jaringan lokal.

`localhost` hanya menghubungkan proses pada PC yang sama. Untuk PC berbeda,
diperlukan server lokal pada satu PC yang dapat diakses melalui alamat IP
jaringan lokal (LAN), dengan pengaturan firewall yang sesuai.

Teknologi desktop yang dipilih adalah **Electron**, yang dapat membungkus
aplikasi menjadi aplikasi PC. Packaging Electron, komunikasi localhost/LAN,
dan sinkronisasi data belum diimplementasikan pada tahap ini.

## Struktur modul setelah pemisahan

- `tabelbase/TabelbasePanel.tsx` hanya merangkai panel existing.
- `tabelbase/useTabelbaseState.ts` menangani state, filter, seleksi, dan efek.
- `tabelbase/useTabelbasePanel.ts` menangani operasi data dan modal.
- `tabelbase/TabelbaseWorkspace.tsx`, `TabelbaseDataTable.tsx`, dan
  `TabelbaseModal.tsx` memisahkan render navigasi, tabel, serta formulir.
- `tabelbase/tabelbase.models.tsx` membangun model dua tabel.
- `arsip/` memisahkan sidebar, tabel, toolbar, grafik, top bar, dan modal.
- `pembukuan/` memisahkan header, sidebar absensi, tabel jadwal, dan modal.
- CSS Module di setiap folder mengikuti tanggung jawab komponen; tidak ada
  stylesheet monolitik lama yang masih diimpor.

## Lokasi berkas

- Komponen existing: `src/components/board/tabelbase/TabelbasePanel.tsx`
- Kompatibilitas existing: `src/components/board/TabelbasePanel.tsx` (re-export)
- Komponen arsip: `src/components/board/arsip/ArsipPenjualanPanel.tsx`
- Kompatibilitas arsip: `src/components/board/ArsipPenjualanPanel.tsx` (re-export)
- Style existing: modul CSS di `src/components/board/tabelbase/`
- Style arsip: modul CSS di `src/components/board/arsip/`
- Data Tabelbase: `src/data/tabelbase.ts`
- Data arsip: `src/data/arsip.ts`
