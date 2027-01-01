# Tabelbase — Catatan Panel

> Navigasi **Tabelbase** memuat `ArsipPenjualanPanel` dari referensi HTML.
> Navigasi **Tambah Produk** tetap memuat `TabelbasePanel` existing. Kedua nav
> memiliki konten yang berbeda; ekspor lama existing tetap tersedia melalui re-export.

Catatan ini menjelaskan panel Tabelbase sebagai template antarmuka bengkel
yang dirancang untuk penggunaan **offline**. Seluruh data yang ditampilkan
masih berupa **data contoh**, bukan data bengkel nyata.

## Bagian panel

- **Arsip Tabelbase** memuat top bar, folder/kalender/filter, tabel penjualan,
  toolbar tengah, grafik bulanan, dan modal input transaksi.
- **Panel existing Tambah Produk** memuat tabel atas dan panel bawah untuk data
  mekanik, servis, stok, dan sistem.
- **Tabel atas** menampilkan katalog dengan skema kasir yang sama dengan
  Beranda (Kode Part, Nama Sparepart, Merk, Tipe Motor, Harga Jual, Stok),
  termasuk kolom tambahan yang sudah diterbitkan; baris dapat dipilih
  untuk disalin ke area kerja bawah.
- **Panel bawah** adalah area kerja berbasis skema kasir: Kode Part, Nama
  Sparepart, Merk, Tipe Motor, Harga Jual, Stok. Empat kolom identitas
  (Kode Part, Nama Sparepart, Merk, Tipe Motor) sengaja dikunci agar skema
  halaman kasir tidak berubah tak sengaja; Harga Jual dan Stok bebas
  diedit dan pengguna dapat menambah kolom sendiri.
- **Baris kosong** pada panel bawah adalah area input untuk membuat draft
  barang baru. Draft baris kosong dikonsumsi oleh tombol **Terapkan**
  maupun **Tambah Stok**: draft valid diterapkan ke tabel atas, sedangkan
  draft tidak valid dibuang (perlu diketik ulang).
- **Tombol Simpan** menyimpan perubahan data di state Tabelbase.
- **Tombol Terapkan** pada tab **STOK BARANG** menerapkan draft ke tabel
  atas lalu menerbitkan katalog spare part ke content Beranda (halaman
  kasir) beserta skema kolom kasirnya, sehingga kasir mudah mencari nama
  barang, harga, dan tipe motor. Jasa servis tidak diterbitkan ke Beranda;
  publikasi jasa servis ke Pembukuan belum diimplementasikan.

## Alur interaksi yang dicatat

1. Pengguna memilih salah satu nama atau baris pada tabel atas.
2. Data baris tersebut muncul pada formulir panel bawah untuk diedit.
3. Tombol **Tugaskan ke Pit** memindahkan atau menerapkan data edit dari panel
   bawah ke tabel atas.
4. Tombol **Simpan** menyimpan perubahan sebelum data diterbitkan.
5. Tombol **Terapkan** pada tab **STOK BARANG** menerapkan seluruh draft
   (termasuk baris kosong) ke tabel atas, lalu meneruskan katalog dan skema
   kolom kasir ke content Beranda.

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
