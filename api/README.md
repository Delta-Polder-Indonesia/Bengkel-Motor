# API Bengkel Motor (Tahap 9)

Server REST + PostgreSQL untuk menggantikan penyimpanan `localStorage`
(`bengkel.*.v1`). Frontend tetap berjalan penuh tanpa backend selama
`VITE_MODE_DATA` tidak diisi (`lokal`).

Aturan yang melekat: bengkel **bebas pajak dan tanpa diskon**, jadi total nota
selalu `subtotal + jasa_servis`, tanpa kolom pajak maupun potongan.

## Menjalankan

```bash
cp .env.example .env        # isi DATABASE_URL dan SESSION_SECRET
npm ci
npm run db:migrate          # terapkan migrasi skema + view
npm run db:seed             # buat admin pertama dan data contoh
npm run api:start           # server di PORT (bawaan 3001)
```

Perintah lain:

| Perintah | Kegunaan |
| --- | --- |
| `npm run api:build` | bundel API ke `api/dist/main.js` (Vite SSR build) |
| `npm run api:dev` | build lalu jalankan server |
| `npm run db:migrate` | jalankan migrasi yang belum diterapkan |
| `npm run db:seed` | admin pertama + data contoh (`src/data`) |
| `npm run uji:api` | uji integrasi memakai PostgreSQL tertanam |
| `npm run uji:lokal` | uji regresi mode lokal (jsdom) |

## Variabel lingkungan

| Nama | Wajib | Isi |
| --- | --- | --- |
| `DATABASE_URL` | ya | koneksi PostgreSQL, mis. `postgres://user:sandi@host:5432/bengkel` |
| `SESSION_SECRET` | produksi | minimal 32 karakter; cookie sesi ditandatangani di atasnya |
| `PORT` | tidak | port server, bawaan `3001` |
| `APP_ORIGIN` | tidak | origin frontend untuk CORS, bawaan `http://localhost:5173` |
| `NODE_ENV` | tidak | `production` mengaktifkan cookie `Secure` dan mewajibkan secret panjang |
| `ALLOW_DEMO_RESET` | tidak | `false` di produksi; reset demo hanya untuk pengembangan |
| `SESSION_JAM` | tidak | lama sesi, bawaan `12` jam |
| `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAMA` | tidak | akun admin pertama saat seed |

Frontend memakai `VITE_MODE_DATA` (`lokal` atau `server`) dan
`VITE_API_BASE_URL` (bawaan `/api`, sehingga sebaiknya frontend dan API berada
di satu domain induk agar cookie `SameSite=Lax` sah).

## Rute

| Metode dan jalur | Akses | Keterangan |
| --- | --- | --- |
| `GET /api/kesehatan` | publik | cek server dan koneksi database |
| `POST /api/auth/masuk` | publik | set cookie sesi `httpOnly`; 5 percobaan per menit |
| `POST /api/auth/keluar` | sesi | hapus sesi |
| `GET /api/auth/me` | publik | pengguna sesi atau `null` |
| `GET /api/stok` | sesi | master barang + tampilan Beranda turunan |
| `PUT /api/stok` | admin | simpan master barang; selisih stok dicatat `koreksi` |
| `GET /api/transaksi` | sesi | riwayat nota terbaru |
| `POST /api/transactions` | sesi | BAYAR; wajib `Idempotency-Key` |
| `GET /api/pembukuan` | sesi | kas masuk + arsip (turunan nota, hanya baca) |
| `PUT /api/pembukuan` | admin | ditolak `405 HANYA_BACA` |
| `GET/PUT /api/mekanik` | sesi / admin | mekanik dan absensi shift |
| `GET/PUT /api/servis` | sesi | antrian servis |
| `GET /api/sistem` | sesi | profil bengkel dan ukuran kertas |
| `PUT /api/sistem` | admin | simpan profil dan ukuran kertas |
| `POST /api/migrasi/impor` | admin | impor sekali jalan enam kunci localStorage (9C) |

## Aturan BAYAR

1. Klien hanya mengirim `pelanggan`-netral: `items[].part_code`, `qty`,
   `mekanikId`, `jasaServis`, `tunai`, dan `idempotencyKey`. Harga dan nama
   barang diambil server dari `parts`.
2. Transaksi berjalan `SERIALIZABLE`; baris `parts` dikunci
   `FOR UPDATE ... ORDER BY code` supaya dua kasir tidak memotong stok yang
   sama dan tidak deadlock.
3. `transactions.idempotency_key` unik: pengulangan mengembalikan nota yang
   sama (`ulang: true`) tanpa memotong stok lagi.
4. Nomor nota dari `nota_counters` per tanggal (zona `Asia/Jakarta`), sehingga
   tidak ada nomor kembar.
5. Setiap pemotongan menulis `stock_movements` (`tipe = keluar`, `ref_nota`).
6. Stok kurang, barang tidak ada, atau uang kurang menghasilkan `409`/`400`
   tanpa perubahan data.

## Impor 9C

`POST /api/migrasi/impor` menerima `{sistem, stok, transaksi, pembukuan,
mekanik, servis}` dari localStorage dan menulis semuanya dalam satu transaksi
database:

- Nota yang nomornya sudah ada tidak ditimpa; penghitung harian dinaikkan ke
  urutan tertinggi.
- Kas masuk dan arsip yang cocok dengan nota hanya dihitung (`kasMasukCocok`,
  `arsipCocok`) karena keduanya turunan view.
- Baris tanpa nota asal masuk `pembukuan_manual` dengan id aslinya
  (`ON CONFLICT DO NOTHING`), jadi impor ulang tidak menggandakan.
- Nominal negatif, tanggal tidak sah (termasuk 2026-02-31), atau id kosong
  ditolak dan dilaporkan pada `peringatan`.
- Ringkasan jumlah per entitas dicatat di `audit_log`.

## Struktur

- `api/src/app.ts` - perakitan Fastify, CORS, pembatas percobaan masuk.
- `api/src/rute/index.ts` - seluruh rute dan pemetaan galat.
- `api/src/domain/` - aturan bisnis: `transaksi.ts` (BAYAR), `impor.ts` (9C),
  `pembukuan.ts` (view), `snapshot.ts` (data per domain), `sesi.ts` dan
  `kripto.ts` (argon2id, cookie), `angka.ts`, `nota.ts`, `galat.ts`.
- `api/src/db/` - kontrak `Db`, kolam `pg`, penjalan migrasi.
- `api/src/migrasi/` - SQL skema (001) dan view Pembukuan (002).
- `api/src/skema.ts` - validasi zod tiap permintaan.

## Catatan teknis

- Skema ditulis sebagai SQL biasa (bukan Prisma) karena mesin Prisma tidak bisa
  diunduh pada lingkungan pengembangan ini; padanan migrasi tetap berurutan dan
  tercatat di `schema_migrations`.
- Sandi memakai **argon2id** dari `@noble/hashes` (tanpa modul native) dengan
  parameter `t=2, m=19456, p=1`. Hanya SHA-256 token sesi yang disimpan.
- Kolom JSON (`parts.extra_cells`, `audit_log.detail`) disimpan sebagai `text`
  berisi JSON agar skema portabel tanpa ekstensi tambahan.
