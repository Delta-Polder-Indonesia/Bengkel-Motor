# Kebijakan Keamanan

## Versi yang didukung

Repository ini masih pada tahap template antarmuka dan belum memiliki
rilis versi. Perbaikan keamanan diterapkan langsung pada branch utama
(`main`); pengguna deployment disarankan mengikuti branch tersebut.

## Melaporkan kerentanan

Jangan membuka issue publik untuk laporan keamanan. Gunakan fitur
**private vulnerability reporting** GitHub melalui tab **Security**
pada repository ini, lalu pilih **Report a vulnerability** bila tombol
tersebut telah diaktifkan pemilik repo. Melalui jalur itu, laporan
hanya terlihat oleh tim pemelihara.

Bila private vulnerability reporting belum aktif, masalah keamanan dapat
disampaikan secara privat kepada pemilik repository melalui profil
GitHub-nya — jangan menulis detail kerentanan (langkah eksploitasi,
kredensial, atau data pelanggan) pada kanal publik.

Dalam laporan, sertakan bila memungkinkan:

- ringkasan masalah dan dampaknya,
- langkah reproduksi atau bukti konsep,
- komponen/file yang terdampak,
- versi atau commit yang digunakan,
- saran perbaikan bila ada.

Pemelihara akan berupaya menanggapi dan menindaklanjuti laporan dengan
segera sesuai kapasitas proyek, dan akan mengoordinasikan waktu
pengumuman publik bersama pelapor.

## Hal yang tidak boleh masuk repository

- kredensial, token, kata sandi, atau kunci API,
- file `.env` berisi nilai nyata,
- data pelanggan, kendaraan, transaksi, atau dokumen bengkel yang nyata,
- hasil build (`dist/`) dan dependensi lokal (`node_modules/`).

Bila sebuah secret terlanjur ter-commit, beri tahu pemelihara melalui
jalur privat di atas secepatnya: secret yang sudah masuk riwayat Git
harus dianggap bocor dan wajib diganti, bukan sekadar dihapus dari
commit terakhir.
