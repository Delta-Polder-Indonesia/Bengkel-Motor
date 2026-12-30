# Tabelbase — Catatan Panel

Catatan ini menjelaskan panel Tabelbase sebagai template antarmuka bengkel
yang dirancang untuk penggunaan **offline**. Seluruh data yang ditampilkan
masih berupa **data contoh**, bukan data bengkel nyata.

## Bagian panel

- **Tabel atas** menampilkan data aktif yang dapat dipilih pengguna.
- **Panel bawah** digunakan untuk menambah atau mengedit data yang berasal
  dari tabel atas.
- **Tombol Simpan** menyimpan perubahan data di state Tabelbase.
- **Tombol Terapkan** menerbitkan data yang sudah diinput ke Beranda dan
  Pembukuan.

## Alur interaksi yang dicatat

1. Pengguna memilih salah satu nama atau baris pada tabel atas.
2. Data baris tersebut muncul pada formulir panel bawah untuk diedit.
3. Tombol **Tugaskan ke Pit** memindahkan atau menerapkan data edit dari panel
   bawah ke tabel atas.
4. Tombol **Simpan** menyimpan perubahan sebelum data diterbitkan.
5. Tombol **Terapkan** meneruskan data yang sudah diinput ke Beranda dan
   Pembukuan.

## Catatan implementasi dan mode offline

Panel dirancang untuk mode offline, bukan untuk bergantung pada internet.
Pada tahap saat ini, perubahan data masih disimpan sementara di state
komponen dan data contoh belum tersimpan ke file lokal.

Rencana berikutnya adalah data harian dapat diunduh langsung ke file lokal.
Fitur unduh file lokal **belum diimplementasikan** pada tahap ini.

Publikasi ke Beranda dan Pembukuan tetap memerlukan state bersama. Tombol
Terapkan pada template tidak boleh dianggap sebagai publikasi nyata maupun
unduhan file lokal.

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

## Lokasi berkas

- Komponen: `src/components/board/TabelbasePanel.tsx`
- Style: `src/components/board/TabelbasePanel.module.css`
- Data contoh: `src/data/tabelbase.ts`
