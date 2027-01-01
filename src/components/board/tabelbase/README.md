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
- **Tombol Simpan** menyimpan perubahan data di state Tabelbase.
- **Tombol Terapkan** pada tab **STOK BARANG** menerbitkan tabel atas ke
  content Beranda (halaman kasir) dengan daftar kolom yang sama persis
  (No + skema Stock Barang) beserta kolom tambahan buatan pengguna.
  Kolom "No" di Beranda adalah nomor baris, sama seperti tabel atas. Draft area kerja yang belum di-push lewat
  Tambah Stok ikut dimasukkan lebih dulu, lalu diumumkan di toast, sehingga
  menekan Terapkan tidak pernah kehilangan hasil edit. Pada tab lain tombol
  ini memberi pesan bahwa penerbitan hanya tersedia di tab STOK BARANG.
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
5. Tombol **Terapkan** meneruskan tabel atas beserta skemanya ke content
   Beranda, sehingga baris dan nilai di Beranda sama dengan tabel atas.
   Draft yang masih tertinggal di area kerja dimasukkan lebih dulu pada
   aksi yang sama.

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
