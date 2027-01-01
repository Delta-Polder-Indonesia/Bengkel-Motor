# Rencana Tahap 9: backend, database, autentikasi, deployment

Status: rencana **disetujui** dan **9A sampai 9F sudah dikerjakan di working
tree** (belum di-commit). Mode lokal tetap bawaan sehingga Tahap 1-8 berjalan
seperti sebelumnya; backend, autentikasi, dan dokumentasi deploy ada di
`api/`, `uji/`, dan `docs/deploy-tahap-9.md`.

Tujuan: memindahkan sumber data dari `localStorage` (`bengkel.*.v1`) ke API
dan PostgreSQL tanpa mengubah perilaku yang sudah selesai pada Tahap 1-8.

## 1. Pagar yang tidak boleh berubah

1. **Bebas pajak dan tanpa diskon.** Total nota adalah subtotal barang
   ditambah jasa servis. Tidak ada kolom pajak, PPN, potongan, atau diskon per
   item, baik di database, API, maupun UI.
2. **Alur Tahap 1-8 tetap sama.** Stok hanya berkurang saat BAYAR, nota
   bernomor `TRX-YYYYMMDD-0001`, kas masuk dan arsip terbit sekali per nota
   (idempoten `#part` / `#jasa`), Servis ke Kasir hanya mengisi footer,
   Mekanik dan Transaksi hanya membaca.
3. **Satu pintu impor.** Semua akses data tetap lewat `src/data/index.ts`;
   komponen tidak memanggil `fetch` langsung.
4. **Mode lokal tetap hidup.** Aplikasi harus masih bisa dijalankan tanpa
   backend (untuk pratinjau dan uji tampilan) sampai seluruh domain pindah.
5. **Tanpa emoji**, UI dan dokumen berbahasa Indonesia.

## 2. Stack dan skema database

### 2.1 Pilihan teknologi

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Frontend | Vite + React 18 (sudah ada) | tidak berubah, hanya lapisan akses data yang baru |
| API | Node 20 + Fastify + TypeScript, REST JSON | ringan, tipe ketat, satu bahasa dengan frontend |
| Validasi | zod di setiap endpoint | masukan ditolak sebelum menyentuh database |
| Database | PostgreSQL 15+ (Supabase atau Neon) | transaksi, constraint, dan penguncian baris yang dibutuhkan |
| Akses database | Prisma (migrasi + tipe) | skema dan migrasi terlacak di git |
| Autentikasi | sesi cookie httpOnly + argon2id | tidak ada token di `localStorage`, aman dari XSS |
| Monorepo | `api/` baru di repo yang sama, `npm run build` tetap | CI dan review tetap satu tempat |

### 2.2 Skema tabel

```sql
-- Pengguna dan sesi
CREATE TYPE peran_pengguna AS ENUM ('admin', 'kasir');

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username      text NOT NULL UNIQUE,
  nama          text NOT NULL,
  peran         peran_pengguna NOT NULL DEFAULT 'kasir',
  password_hash text NOT NULL,
  aktif         boolean NOT NULL DEFAULT true,
  dibuat_pada   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- Pengaturan bengkel: satu baris saja (pengganti bengkel.sistem.v1)
CREATE TABLE settings (
  id            smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nama_bengkel  text NOT NULL,
  alamat        text NOT NULL DEFAULT '',
  kontak        text NOT NULL DEFAULT '',
  ukuran_kertas text NOT NULL DEFAULT '80mm' CHECK (ukuran_kertas IN ('58mm','80mm')),
  diperbarui_pada timestamptz NOT NULL DEFAULT now()
);

-- Stok (pengganti bengkel.stok-barang.v1, bagian parts)
CREATE TABLE parts (
  code        text PRIMARY KEY,              -- Kode Part, mis. SP-011
  name        text NOT NULL,
  merk        text NOT NULL DEFAULT '',
  motor       text NOT NULL DEFAULT '',
  category    text NOT NULL DEFAULT '',
  stock       integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  price       numeric(12,0) NOT NULL DEFAULT 0 CHECK (price >= 0),
  rak         text NOT NULL DEFAULT '',
  extra_cells jsonb NOT NULL DEFAULT '{}'::jsonb,  -- kolom tambahan Stok
  aktif       boolean NOT NULL DEFAULT true,
  diperbarui_pada timestamptz NOT NULL DEFAULT now()
);

-- Jejak pergerakan stok: satu-satunya cara mengubah parts.stock
CREATE TABLE stock_movements (
  id           bigserial PRIMARY KEY,
  part_code    text NOT NULL REFERENCES parts(code),
  tipe         text NOT NULL CHECK (tipe IN ('masuk','keluar','koreksi')),
  qty          integer NOT NULL,            -- bertanda: negatif untuk keluar
  stok_setelah integer NOT NULL CHECK (stok_setelah >= 0),
  ref_nota     text,                        -- nomor nota bila tipe keluar
  dibuat_oleh  uuid REFERENCES users(id),
  dibuat_pada  timestamptz NOT NULL DEFAULT now()
);

-- Nomor nota unik per hari (pengganti hitungan urutan dari array lokal)
CREATE TABLE nota_counters (
  tanggal date PRIMARY KEY,
  urutan  integer NOT NULL DEFAULT 0
);

-- Transaksi (pengganti bengkel.transaksi.v1)
CREATE TABLE transactions (
  nomor            text PRIMARY KEY,        -- TRX-20270101-0001
  tanggal          date NOT NULL,           -- tanggal lokal bengkel
  waktu            timestamptz NOT NULL DEFAULT now(),
  mekanik_id       text REFERENCES mechanics(id),
  mekanik_nama     text NOT NULL DEFAULT '',-- snapshot nama saat nota dibuat
  jasa_servis      numeric(12,0) NOT NULL DEFAULT 0 CHECK (jasa_servis >= 0),
  subtotal         numeric(12,0) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  total            numeric(12,0) NOT NULL,
  tunai            numeric(12,0) NOT NULL,
  kembalian        numeric(12,0) NOT NULL,
  status           text NOT NULL DEFAULT 'LUNAS' CHECK (status = 'LUNAS'),
  idempotency_key  text NOT NULL UNIQUE,    -- kunci anti dobel potong
  dibuat_oleh      uuid REFERENCES users(id),
  dibuat_pada      timestamptz NOT NULL DEFAULT now(),
  CHECK (total = subtotal + jasa_servis),   -- bebas pajak, tanpa diskon
  CHECK (tunai >= total),
  CHECK (kembalian = tunai - total)
);

CREATE TABLE transaction_items (
  id        bigserial PRIMARY KEY,
  nomor     text NOT NULL REFERENCES transactions(nomor) ON DELETE CASCADE,
  part_code text NOT NULL,
  nama      text NOT NULL,                  -- snapshot nama barang
  satuan    text NOT NULL DEFAULT 'pcs',
  harga     numeric(12,0) NOT NULL CHECK (harga >= 0),
  qty       integer NOT NULL CHECK (qty > 0),
  subtotal  numeric(12,0) NOT NULL,
  CHECK (subtotal = harga * qty)
);

CREATE INDEX transaction_items_nomor ON transaction_items(nomor);

-- Mekanik dan absensi (pengganti bengkel.mekanik.v1)
CREATE TABLE mechanics (
  id             text PRIMARY KEY,          -- MK-01, sama seperti data sekarang
  nama           text NOT NULL,
  spesialisasi   text NOT NULL DEFAULT '',
  telepon        text NOT NULL DEFAULT '',
  status         text NOT NULL DEFAULT 'Aktif' CHECK (status IN ('Aktif','Cuti')),
  komisi_jenis   text NOT NULL DEFAULT 'persen' CHECK (komisi_jenis IN ('persen','nominal')),
  komisi_nilai   numeric(12,0) NOT NULL DEFAULT 10 CHECK (komisi_nilai >= 0),
  aktif          boolean NOT NULL DEFAULT true
);

CREATE TABLE attendance (
  id         text PRIMARY KEY,              -- <tanggal>#<mekanik_id>
  tanggal    date NOT NULL,
  mekanik_id text NOT NULL REFERENCES mechanics(id),
  shift      text NOT NULL CHECK (shift IN ('Pagi','Siang','Malam')),
  status     text NOT NULL CHECK (status IN ('Hadir','Izin')),
  UNIQUE (tanggal, mekanik_id)
);

-- Antrian servis (pengganti bengkel.servis.v1)
CREATE TABLE services (
  id             text PRIMARY KEY,          -- SRV-01
  nopol          text NOT NULL,
  motor          text NOT NULL DEFAULT '',
  keluhan        text NOT NULL DEFAULT '',
  mekanik_id     text REFERENCES mechanics(id),
  mekanik_nama   text NOT NULL DEFAULT '',
  estimasi       numeric(12,0) NOT NULL DEFAULT 0 CHECK (estimasi >= 0),
  status         text NOT NULL DEFAULT 'Menunggu'
                 CHECK (status IN ('Menunggu','Dikerjakan','Selesai')),
  dibuat_pada    timestamptz NOT NULL DEFAULT now(),
  dikirim_pada   timestamptz,
  transaction_nomor text REFERENCES transactions(nomor),  -- sekali tertagih
  UNIQUE (transaction_nomor)
);

-- Catatan Pembukuan lama yang tidak punya nota asal (lihat bagian 3.6)
CREATE TABLE pembukuan_manual (
  id         text PRIMARY KEY,              -- id asli dari localStorage
  jenis      text NOT NULL CHECK (jenis IN ('kas_masuk','arsip')),
  nomor_nota text NOT NULL DEFAULT '',      -- kosong bila memang tanpa nota
  kategori   text NOT NULL DEFAULT '',
  tanggal    date,
  jam        text NOT NULL DEFAULT '',
  waktu      timestamptz,
  keterangan text NOT NULL DEFAULT '',
  mekanik    text NOT NULL DEFAULT '',
  nominal    numeric(12,0) NOT NULL DEFAULT 0 CHECK (nominal >= 0),
  sumber     text NOT NULL DEFAULT 'impor-lokal',
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

-- Pembukuan di server: turunan nota digabung catatan manual lama
CREATE VIEW v_kas_masuk AS
SELECT t.nomor AS nomor_nota, 'kas_masuk'::text AS jenis, 'Sparepart'::text AS kategori,
       t.tanggal, t.waktu, t.subtotal AS nominal, t.mekanik_nama AS mekanik,
       'nota'::text AS sumber
FROM transactions t WHERE t.subtotal > 0
UNION ALL
SELECT t.nomor, 'kas_masuk', 'Jasa Servis', t.tanggal, t.waktu, t.jasa_servis,
       t.mekanik_nama, 'nota'
FROM transactions t WHERE t.jasa_servis > 0
UNION ALL
SELECT p.nomor_nota, 'kas_masuk', p.kategori, p.tanggal, p.waktu, p.nominal,
       p.mekanik, p.sumber
FROM pembukuan_manual p WHERE p.jenis = 'kas_masuk';

CREATE VIEW v_arsip_penjualan AS
SELECT t.nomor AS id, t.tanggal AS date, t.waktu AS time, t.mekanik_nama AS mechanic,
       t.total, 'nota'::text AS sumber
FROM transactions t
UNION ALL
SELECT p.nomor_nota, p.tanggal, p.waktu, p.mekanik, p.nominal, p.sumber
FROM pembukuan_manual p WHERE p.jenis = 'arsip';

-- Jejak audit admin (reset, impor migrasi, ubah harga)
CREATE TABLE audit_log (
  id         bigserial PRIMARY KEY,
  user_id    uuid REFERENCES users(id),
  aksi       text NOT NULL,
  entitas    text NOT NULL,
  entitas_id text NOT NULL DEFAULT '',
  detail     jsonb NOT NULL DEFAULT '{}'::jsonb,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);
```

Keputusan penting:

- **Pembukuan tidak disalin lagi.** Kas masuk (`Sparepart`, `Jasa Servis`) dan
  Arsip penjualan sekarang dibentuk dari `transactions` + `transaction_items`
  lewat view SQL. Dengan begitu Tahap 5 menjadi idempoten secara struktur:
  tidak ada baris kedua yang mungkin lahir dari cetak ulang. Tabel
  `kas_masuk` baru dibuat nanti bila kas masuk manual (mis. pengeluaran atau
  setoran) benar-benar masuk cakupan.
- **Snapshot harga dan nama** disimpan di `transaction_items` supaya nota lama
  tidak berubah ketika master barang diperbarui, sama seperti perilaku
  `NotaKasir` sekarang.
- **Kolom tampilan Stok yang bisa diedit** (header fleksibel) tidak dipaksa
  masuk skema: isinya tetap di `extra_cells` (jsonb) dan pengaturan kolom
  disimpan sebagai satu baris `jsonb` di `settings` bila fitur itu
  dipertahankan.

### 2.3 Mencegah race condition dan pemotongan ganda

1. **Satu endpoint untuk BAYAR**: `POST /api/transactions`. Klien mengirim
   `Idempotency-Key` (uuid yang dibuat sekali per percobaan bayar, disimpan
   pada state transaksi Kasir), daftar `{ part_code, qty }`, `mekanik_id`,
   `jasa_servis`, dan `tunai`. Harga dan nama **tidak** dikirim klien.
2. **Kunci baris berurutan.** Di dalam satu transaksi database, stok dibaca
   `SELECT ... FROM parts WHERE code = ANY($1) ORDER BY code FOR UPDATE`.
   Pengurutan kode mencegah deadlock antar kasir.
3. **Isolasi `SERIALIZABLE`** untuk endpoint BAYAR dan Tambah Stok. Bila
   PostgreSQL mengembalikan `40001`, server mengulang satu kali dengan
   pembacaan baru; bila tetap gagal, klien menerima `409` dan keranjang tidak
   berubah.
4. **Kunci idempoten.** `transactions.idempotency_key` unik. Replay dari klik
   ganda atau retry jaringan mengembalikan nota yang sudah ada (`200`), bukan
   nota kedua, dan tidak memotong stok dua kali.
5. **Constraint sebagai jaring terakhir.** `parts.stock >= 0`,
   `CHECK (total = subtotal + jasa_servis)`, dan `qty > 0` menolak data cacat
   walaupun logika aplikasi salah.
6. **Nomor nota unik.** Dalam transaksi yang sama:
   `INSERT INTO nota_counters (tanggal, urutan) VALUES ($1, 1) ON CONFLICT (tanggal) DO UPDATE SET urutan = nota_counters.urutan + 1 RETURNING urutan`.
   `transactions.nomor` adalah primary key, jadi nomor kembar mustahil. Zona
   waktu diambil dari `TZ=Asia/Jakarta` di server agar batas hari sama dengan
   yang dilihat kasir.
7. **Antrian servis tidak bisa tertagih dua kali.** `services.transaction_nomor`
   unik; BAYAR yang menyertakan `service_id` yang sudah tertagih ditolak `409`.
8. **Setiap perubahan stok meninggalkan `stock_movements`** sehingga selisih
   bisa direkonsiliasi dan tidak ada pemotongan "siluman".

## 3. Migrasi bertahap dari localStorage

Pola: **adapter**. Komponen tetap memanggil fungsi domain, sedangkan modul
`src/data/repositori/*` memilih implementasi lokal atau API berdasarkan satu
flag `MODE_DATA` (`lokal` atau `server`, dari `VITE_MODE_DATA`).

| Kunci localStorage | Tabel tujuan | Catatan migrasi |
| --- | --- | --- |
| `bengkel.stok-barang.v1` | `parts` (+ `stock_movements` saat Tambah Stok) | `orders`, `skemaAreaKerja`, `partsTerbit`, `beranda` adalah state tampilan: cukup disimpan sebagai `jsonb` di `settings` atau dibuang bila fitur draft diganti |
| `bengkel.transaksi.v1` | `transactions` + `transaction_items` | nomor nota dipakai apa adanya, `idempotency_key` lama diisi `impor:<nomor>` |
| `bengkel.pembukuan.v1` | `transactions` (turunan) + `pembukuan_manual` (hanya baris tanpa nota) | kas masuk dan arsip yang cocok dengan nota tidak disalin, cukup dicocokkan angkanya; baris tanpa nota asal masuk `pembukuan_manual` seperti dijelaskan bagian 3.6 |
| `bengkel.mekanik.v1` | `mechanics` + `attendance` | id `MK-NN` dan id absensi `<tanggal>#<mekanik>` dipertahankan |
| `bengkel.servis.v1` | `services` | id `SRV-NN` dipertahankan, `dikirimPada` menjadi `dikirim_pada` |
| `bengkel.sistem.v1` | `settings` | satu baris, `profil` dipecah ke `nama_bengkel`, `alamat`, `kontak` |

Tahapan:

- **9A - kontrak dan mode ganda.** Tambah `src/data/api/` (tipe respons,
  klien `fetch` dengan cookie `credentials: "include"`, penanganan `401`/`409`)
  dan `src/data/repositori/` dengan dua implementasi per domain. `npm run
  build` tetap lulus dan aplikasi tetap berjalan penuh dengan `MODE_DATA=lokal`.
- **9B - skema dan seed.** Migrasi Prisma, `db:seed` dari data contoh yang
  sudah ada (`partMasterContoh`, `mekanikAwal()`, `PENGATURAN_AWAL`), tanpa
  data bengkel nyata.
- **9C - impor sekali jalan.** Endpoint admin `POST /api/migrasi/impor`
  menerima isi keenam kunci beserta `versi` dan `disimpanPada`, memvalidasi
  bentuk dengan zod, lalu menulis per entitas dalam satu transaksi database.
  Hasilnya ringkasan jumlah baris per entitas dan ditolak bila versi tidak
  dikenal. Alternatif tanpa browser: skrip CLI `npm run db:impor -- berkas.json`.
- **9D - pindah domain satu per satu**, urut dari yang paling sedikit
  ketergantungan: `settings` -> `parts` -> `mechanics` + `attendance` ->
  `services` -> `transactions` -> Pembukuan/Arsip (view). Tiap domain:
  baca dari API, tulis ke API, paritas angka diuji sebelum lanjut.
- **9E - matikan tulis lokal.** `*Storage.ts` tinggal jalur baca (khusus
  impor) dan cache offline; semua penulisan lewat API.
- **9F - bersih-bersih.** Hapus jalur tulis localStorage, perbarui
  `README.md`, README tiap folder, dan `docs/rencana-tahap-9.md` menjadi
  catatan "selesai".

### 3.6 Entri Pembukuan dan Arsip lama di luar transaksi

Isi `bengkel.pembukuan.v1` tidak selalu berpasangan dengan nota. Ada dua
kemungkinan asal baris:

1. **Turunan nota Kasir** (alur normal Tahap 5). Baris seperti ini punya
   `nomorNota` yang sama dengan `transactions.nomor` (kas masuk memakai id
   `<nomor>#part` atau `<nomor>#jasa`, arsip memakai `<nomor>`).
2. **Baris tanpa nota asal**, mis. sisa data demo, baris yang ditulis saat
   satu kunci localStorage gagal disimpan (risiko desinkronisasi enam kunci),
   atau catatan manual yang lebih lama dari Tahap 5.

Perlakuan impor 9C:

1. Impor nota lebih dulu (`transactions` + `transaction_items`), baru
   kemudian membaca `bengkel.pembukuan.v1`.
2. Setiap baris kas masuk dan arsip dicocokkan lewat `nomorNota` atau `id`.
   Bila notanya ada, baris **tidak ditulis** karena sudah menjadi turunan
   view; nilainya hanya dibandingkan untuk uji paritas (nominal, tanggal,
   kategori, mekanik). Selisih dicatat di `audit_log` dan muncul sebagai
   peringatan pada ringkasan impor.
3. Baris yang tidak punya nota asal disimpan ke `pembukuan_manual` dengan
   `id` aslinya, `jenis` (`kas_masuk` atau `arsip`), dan `sumber =
   'impor-lokal'`. Primary key memakai id asli sehingga impor ulang tidak
   menghasilkan baris ganda (idempoten), dan baris ini tampil di UI sebagai
   "catatan lama" tanpa tombol ubah.
4. Baris dengan nominal negatif, tanggal tidak sah, atau id kosong ditolak
   dan dilaporkan pada `peringatan`, bukan dibuang diam-diam.
5. Ringkasan impor membedakan empat angka: `kasMasukCocok`,
   `kasMasukManual`, `arsipCocok`, dan `arsipManual`, sehingga admin bisa
   melihat berapa baris yang menjadi turunan dan berapa yang menjadi catatan
   manual sebelum menekan "selesai".
6. Setelah impor, `bengkel.pembukuan.v1` hanya dibaca (bukan dihapus) sampai
   admin memverifikasi paritas; penghapusan kunci lama dilakukan pada 9F.

Kriteria paritas untuk setiap domain: angka rekap harian, total nota, jumlah
stok, dan komisi mekanik harus identik sebelum dan sesudah pindah.

## 4. Autentikasi dan hak akses

- `POST /api/auth/login` (username + password, argon2id), sesi disimpan di
  tabel `sessions` dan dikirim sebagai cookie `httpOnly; Secure; SameSite=Lax`.
  `POST /api/auth/logout`, `GET /api/auth/me`.
- Rate limit login 5 percobaan per menit per IP + username, jeda bertahap
  setelah gagal berulang.
- Sesi kedaluwarsa 12 jam, diperbarui saat aktif; semua endpoint selain
  `login` dan `health` wajib sesi.

| Aksi | Admin | Kasir |
| --- | --- | --- |
| Buat nota (BAYAR), baca riwayat hari ini | ya | ya |
| Kirim antrian servis ke Kasir | ya | ya |
| Lihat tab Mekanik, Transaksi, laporan, ekspor CSV | ya | ya (baca) |
| Ubah master barang, harga, Tambah Stok | ya | tidak |
| Ubah data mekanik dan absensi | ya | tidak |
| Ubah profil bengkel dan ukuran kertas | ya | tidak |
| Impor migrasi, reset/arsip data, kelola pengguna | ya | tidak |

Validasi sisi server (semua lewat zod, bukan hanya di klien):

1. Harga satuan, nama barang, dan ketersediaan stok diambil dari database;
   klien hanya mengirim kode barang dan qty.
2. `total`, `subtotal`, dan `kembalian` dihitung server; nilai kiriman klien
   untuk kolom itu diabaikan.
3. `tunai >= total`, `qty` bilangan bulat lebih dari nol, `jasa_servis >= 0`.
4. Tanggal dan jam nota ditentukan server (zona `Asia/Jakarta`), bukan jam
   perangkat kasir.
5. Peran diperiksa di handler, bukan hanya dengan menyembunyikan tombol.
6. Perubahan state memakai header khusus (`X-Requested-With`) dan
   `SameSite=Lax` untuk menutup CSRF lintas situs.
7. `POST /api/admin/reset` hanya untuk admin, wajib konfirmasi teks, dan di
   produksi hanya mengarsipkan (soft delete) bila `ALLOW_DEMO_RESET=false`.

## 5. Environment, build, dan deployment

Variabel lingkungan (contoh di `.env.example`, nilai asli tidak masuk git):

| Nama | Dipakai | Isi |
| --- | --- | --- |
| `DATABASE_URL` | API | koneksi PostgreSQL |
| `SESSION_SECRET` | API | kunci acak 32 byte untuk cookie sesi |
| `APP_ORIGIN` | API | origin frontend yang diizinkan CORS |
| `TZ` | API | `Asia/Jakarta` agar batas hari nota konsisten |
| `PORT` | API | port server |
| `ALLOW_DEMO_RESET` | API | `false` di produksi |
| `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` | seed | hanya untuk membuat admin pertama |
| `VITE_API_BASE_URL` | frontend | alamat API (`/api` bila satu domain) |
| `VITE_MODE_DATA` | frontend | `lokal` atau `server` selama migrasi |

Build dan CI:

- `npm run build` tetap `tsc --noEmit && vite build`.
- Tambahan: `npm run api:build`, `npm run api:dev`, `npm run db:migrate`,
  `npm run db:seed`.
- CI (`.github/workflows/ci.yml`): job `identity` tidak berubah; job `build`
  ditambah service PostgreSQL 15 untuk menjalankan migrasi, seed, dan uji
  API. Rahasia hanya di environment CI, tidak pernah di berkas repo.

Target deployment:

1. **API** di Node host (Railway atau Fly.io) dengan PostgreSQL terkelola.
2. **Frontend** statis di Vercel/Netlify, dengan rewrite `/api/*` ke domain
   API. Pilihan paling aman untuk cookie: satu domain induk
   (`app.bengkel.id` dan `api.bengkel.id`) sehingga `SameSite=Lax` tetap sah.
3. HTTPS wajib, `pg_dump` harian dengan retensi 14 hari, health check
   `GET /api/health`, dan log permintaan tanpa data sensitif.
4. Rollback: migrasi database selalu maju (tanpa `drop`), rilis API bisa
   dikembalikan satu versi; frontend memakai build statis sebelumnya.

## 6. Berkas yang akan disentuh saat implementasi disetujui

Baru:

- `api/` (server, plugin sesi, `routes/*.ts`, `schema/*.ts`, `db/*`)
- `prisma/schema.prisma` + `prisma/migrations/*` + `prisma/seed.ts`
- `src/data/api/klienApi.ts`, `src/data/api/tipeRespons.ts`
- `src/data/repositori/*` (stok, transaksi, mekanik, servis, sistem, pembukuan)
- `src/components/auth/LoginPanel.tsx` + `LoginPanel.module.css`
- `src/data/pengguna.ts` (tipe peran untuk UI), ekspor lewat `src/data/index.ts`
- `.env.example`, `docs/rencana-tahap-9.md` (dokumen ini)

Diubah:

- `src/App.tsx` (sesi, status muat/gagal, mutasi lewat API, kunci idempoten)
- `src/data/index.ts`, `src/data/*Storage.ts` (menjadi cache dan jalur impor)
- `src/components/board/kasir/KasirPanel.tsx` (pesan `409` stok, retry)
- `src/components/board/tabelbase/TabelbasePanel.tsx`,
  `tabelbase/sistem/SistemPanel.tsx` (profil dan reset hanya admin)
- `src/components/board/tabelbase/servis/ServisPanel.tsx` (kirim ke Kasir
  memakai id server)
- `.github/workflows/ci.yml`, `README.md`, README tiap folder

Tidak disentuh: aturan bebas pajak, tata letak dan CSS Modules yang ada,
penomoran nota tampilan, serta seluruh perilaku yang sudah diuji pada
Tahap 1-8.

## 7. Risiko utama

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Kunci idempoten dibuat ulang setiap klik | stok terpotong dua kali | satu kunci per percobaan bayar, disimpan di state sampai nota terbit |
| Retry jaringan tanpa penguncian | nota ganda | `UNIQUE (idempotency_key)` + isolasi `SERIALIZABLE` |
| Deadlock antar kasir | 500 pada jam sibuk | `FOR UPDATE ... ORDER BY code`, retry satu kali |
| Zona waktu server berbeda dari perangkat | nomor nota salah hari | `TZ=Asia/Jakarta`, tanggal dari server |
| Harga dikirim klien | manipulasi nominal | server mengambil harga dan nama dari `parts` |
| Impor gagal separuh | data campur lokal dan server | impor per entitas dalam satu transaksi database + ringkasan + audit |
| Mode ganda dipakai di produksi | angka tidak sinkron | `VITE_MODE_DATA` wajib `server` di build produksi, diperiksa saat rilis |
| Reset demo di produksi | data hilang | `ALLOW_DEMO_RESET=false`, hanya admin, arsip alih-alih hapus |
| Cookie lintas domain | sesi ditolak browser | satu domain induk, `SameSite=Lax`, HTTPS |
| Dua kasir mengubah antrian yang sama | status tertimpa | kolom versi pada `services`, tolak `409` bila versi basi |
| CI tanpa database | migrasi tidak teruji | service PostgreSQL di job `build`, uji integrasi minimal |
| Kehilangan data lokal saat migrasi | riwayat nota hilang | ekspor JSON keenam kunci sebelum impor, simpan 30 hari |

## 8. Urutan persetujuan

1. Setujui stack, skema, dan aturan penguncian pada bagian 2.
2. Setujui urutan migrasi 9A sampai 9F pada bagian 3.
3. Setujui matriks hak akses dan target deployment pada bagian 4 dan 5.
4. Setelah disetujui, implementasi dimulai dari 9A (kontrak dan mode ganda)
   tanpa mengubah perilaku yang sedang berjalan, dan tetap di working tree
   sampai ada instruksi commit.

## 9. Status pelaksanaan 9A (working tree)

Selesai dan belum di-commit. Cakupannya kontrak, tipe, dan adapter saja;
belum ada server, database, maupun perubahan alur Tahap 1-8.

Berkas baru:

- `src/data/api/tipeRespons.ts` - bentuk galat, status sesi, pengguna, dan
  ringkasan impor 9C.
- `src/data/api/klienApi.ts` - klien `fetch` dengan cookie sesi, penanda
  `X-Requested-With`, batas waktu, `Idempotency-Key`, dan `KesalahanApi`
  berkode stabil (`SESI_BERAKHIR`, `TANPA_AKSES`, `KONFLIK`, `HANYA_BACA`,
  `JARINGAN`, `SERVER`, `VALIDASI`).
- `src/data/api/index.ts` - pintu modul API.
- `src/data/repositori/tipeRepositori.ts` - kontrak enam domain plus
  `RepositoriBengkel`, `ModeData`, dan `KesalahanRepositori`.
- `src/data/repositori/modeData.ts` - pembacaan `VITE_MODE_DATA`, bawaan
  `lokal`, nilai tak dikenal jatuh ke `lokal`.
- `src/data/repositori/repositoriLokal.ts` - pembungkus `*Storage.ts`.
- `src/data/repositori/repositoriHttp.ts` - implementasi API; Pembukuan
  hanya baca (`dapatMenulis: false`).
- `src/data/repositori/index.ts` - `buatRepositori()` dan
  `repositoriAktif()` (dibuat malas agar mode lokal tidak menyentuh jaringan).

Diubah:

- `src/data/index.ts` - ekspor lapisan API dan repositori lewat satu pintu.
- `src/vite-env.d.ts` - tipe `VITE_MODE_DATA` dan `VITE_API_BASE_URL`.

Hasil verifikasi:

- `npm run build` lulus, ukuran bundel tetap sama dengan sebelum 9A
  (`index-CZ2Pri-_.js` 329,78 kB) karena mode lokal tidak menyeret kode
  jaringan.
- `VITE_MODE_DATA` tidak diset menghasilkan `lokal`; `bacaModeData` memetakan
  `undefined`, kosong, `lokal`, `LOCAL`, dan `produksi` ke `lokal`, serta
  `server` dan ` Server ` ke `server`.
- Adapter lokal menulis ke kunci yang sama dengan aplikasi
  (`bengkel.sistem.v1`, `bengkel.servis.v1`), dan profil yang ditulis lewat
  repositori langsung terpakai sebagai kepala nota Kasir.
- Adapter HTTP memakai `credentials: include`, `X-Requested-With`, dan
  meneruskan `Idempotency-Key`; `PUT /api/pembukuan` ditolak
  `KesalahanApi(405, HANYA_BACA)`.
- Alur Kasir, stok, nota, Pembukuan, dan rekap Transaksi di mode lokal tetap
  menghasilkan angka yang sama.

Berikutnya (9B): migrasi Prisma, `db:seed` dari data contoh, dan endpoint
baca per domain; kontrak repositori belum perlu berubah sampai 9D.

## 10. Status pelaksanaan 9B sampai 9F (working tree)

Bagian ini menggantikan rencana "berikutnya" pada bagian 9. Semua kode ada di
working tree, belum di-commit.

### 9B - skema, migrasi, seed

- `api/src/migrasi/001_skema_awal.ts`: tabel `users`, `sessions`, `settings`,
  `parts`, `stock_movements`, `mechanics`, `attendance`, `nota_counters`,
  `transactions`, `transaction_items`, `services`, `pembukuan_manual`,
  `audit_log`, plus `schema_migrations`.
- `api/src/migrasi/002_view_pembukuan.ts`: view `v_kas_masuk` dan
  `v_arsip_penjualan` (turunan nota digabung `pembukuan_manual`).
- Constraint bebas pajak: `CHECK (total = subtotal + jasa_servis)`,
  `CHECK (tunai >= total)`, `CHECK (kembalian = tunai - total)`,
  `CHECK (stock >= 0)`.
- `api/src/seed.ts`: admin pertama dari environment + data contoh yang sudah
  ada (`partMasterContoh`, `mekanikAwal()`, `PENGATURAN_AWAL`).

### 9C - impor sekali jalan

- `POST /api/migrasi/impor` (admin) menerima enam kunci sekaligus dan menulis
  dalam satu transaksi database.
- Baris Pembukuan/Arsip yang cocok dengan nota hanya dihitung; yang tanpa nota
  asal masuk `pembukuan_manual` (id asli, `ON CONFLICT DO NOTHING`).
- Nominal negatif, tanggal tidak sah, dan id kosong ditolak serta dilaporkan
  pada `peringatan`. Impor ulang tidak menggandakan nota, gerakan stok, atau
  catatan manual.

### 9D - endpoint dan repositori HTTP

- Rute data: `stok`, `transaksi`, `transactions` (BAYAR), `pembukuan`,
  `mekanik`, `servis`, `sistem`, `kesehatan`.
- `POST /api/transactions` memakai `Idempotency-Key`, isolasi `SERIALIZABLE`,
  `FOR UPDATE ... ORDER BY code`, harga dan nama dari `parts`, nomor nota dari
  `nota_counters`.
- `src/data/repositori/repositoriHttp.ts` memanggil endpoint tersebut dan
  menambah `buatNota()` pada kontrak transaksi.
- `src/data/penulisan.ts` menyatukan penanganan galat: `tulisSimpanan*()` yang
  dulu mengembalikan `null` dan diabaikan kini menjadi `{ ok, pesan }` dan
  ditampilkan sebagai satu bilah peringatan di `App.tsx`.

### 9E - autentikasi, RBAC, mode server

- Sesi cookie `httpOnly`, `Secure` pada produksi, `SameSite=Lax`, token acak
  32 byte; database hanya menyimpan SHA-256 token.
- Sandi argon2id (`@noble/hashes`), parameter `t=2, m=19456, p=1`.
- Matriks hak akses ditegakkan di handler: kasir boleh BAYAR dan mengubah
  antrian; admin untuk master barang, mekanik, profil bengkel, dan impor.
- Mode server: `App.tsx` menampilkan `LoginPanel`, memuat snapshot enam domain,
  dan **tidak menulis localStorage** (`penulisan.ts` memilih API saja).
  Layar BAYAR menunggu jawaban server dan mengunci tombol selama proses.

### 9F - pembersihan dan dokumentasi

- `bersihkanSimpananLokal()` menghapus sisa `bengkel.*.v1` setelah snapshot
  server terbaca lengkap.
- `api/README.md` (rute, env, aturan BAYAR, impor), `.env.example`,
  `docs/deploy-tahap-9.md` (rilis, CI, operasional).
- `.github/workflows/ci.yml`: job `build` menambah `npm run api:build`; job
  baru `api` menjalankan `npm run uji:api` dan `npm run uji:lokal`.
- Uji yang bisa dijalankan ulang: `uji/api.mjs` (PostgreSQL tertanam) dan
  `uji/lokal.mjs` (jsdom).

### Penyimpangan dari rencana dan alasannya

| Rencana | Pelaksanaan | Alasan |
| --- | --- | --- |
| Prisma + migrasi Prisma | SQL biasa (`api/src/migrasi/*.ts`) dengan penjalan sendiri | unduhan mesin Prisma tidak tersedia di lingkungan pengembangan; penguncian baris dan view tetap ditulis apa adanya |
| `argon2` native | argon2id dari `@noble/hashes` | tidak perlu kompilasi native, cocok untuk CI tanpa build tools |
| `extra_cells` dan `detail` bertipe `jsonb` | `text` berisi JSON | portabilitas skema tanpa ekstensi tambahan |
| Kas masuk tabel sendiri | view + `pembukuan_manual` untuk baris lama | idempoten secara struktur dan tetap menampung catatan lama tanpa nota |

### Sisa pekerjaan di luar 9A-9F

- Pembatalan nota, pengeluaran, dan piutang belum punya endpoint.
- Kelola pengguna (tambah/nonaktifkan) masih lewat SQL/seed.
- Tombol `Reset Data Demo` hanya membersihkan data browser; pembersihan data
  server belum disediakan.
