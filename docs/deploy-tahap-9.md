# Panduan deploy dan CI Tahap 9

Dokumen ini melengkapi `docs/rencana-tahap-9.md` dan `api/README.md`. Isinya
langkah rilis API + PostgreSQL, konfigurasi frontend, serta apa yang dijalankan
CI.

## 1. Prasyarat

- Node 20 atau lebih baru.
- PostgreSQL 15 atau lebih baru (Supabase, Neon, atau Postgres terkelola lain).
- Domain HTTPS. Paling aman satu domain induk untuk frontend dan API
  (`app.contoh.id` dan `api.contoh.id`) agar cookie sesi `SameSite=Lax` sah.

## 2. Rilis API

1. Siapkan database dan catat `DATABASE_URL`.
2. Buat `.env` dari `.env.example`, isi `DATABASE_URL`, `SESSION_SECRET`
   (minimal 32 karakter), `APP_ORIGIN`, dan `NODE_ENV=production`.
3. Pasang dan siapkan skema:

   ```bash
   npm ci
   npm run db:migrate
   npm run db:seed        # sekali saja, untuk admin pertama
   npm run api:build
   ```

4. Jalankan `node api/dist/main.js` sebagai layanan (Railway, Fly.io, VPS
   dengan systemd). Server mendengarkan `0.0.0.0:$PORT`.
5. Periksa `GET /api/kesehatan` mengembalikan `{ "ok": true }`.
6. Setelah admin pertama masuk, hapus `SEED_ADMIN_PASSWORD` dari environment
   dan ganti sandi lewat alur admin.

Catatan produksi:

- `ALLOW_DEMO_RESET` wajib `false`.
- Jalankan `npm run db:migrate` pada setiap rilis sebelum proses baru naik.
- Migrasi hanya menambah (tanpa `DROP`), jadi rilis API bisa dikembalikan satu
  versi tanpa memulihkan database.

## 3. Rilis frontend

1. Build dengan `VITE_MODE_DATA=server` dan `VITE_API_BASE_URL=/api` (atau
   `https://api.contoh.id/api`).
2. Unggah hasil `dist/` ke Vercel, Netlify, atau hosting statis.
3. Bila frontend dan API berbeda host, arahkan `/api/*` ke host API lewat
   rewrite/reverse proxy. Jangan menaruh token di `localStorage`: sesi memakai
   cookie `httpOnly` dari server.
4. Jalur migrasi data lama: buka aplikasi sebagai admin, jalankan impor 9C
   (`POST /api/migrasi/impor`) dengan isi enam kunci localStorage. Setelah
   impor berhasil, aplikasi membersihkan sisa kunci lokal pada pemuatan
   berikutnya (9F).

## 4. Yang dijalankan CI

`.github/workflows/ci.yml` memiliki tiga job:

| Job | Isi |
| --- | --- |
| `identity` | menolak commit dengan identitas AI/agent eksplisit |
| `build` | `npm ci`, `npm run build` (typecheck frontend + typecheck API + bundel Vite), `npm run api:build` |
| `api` | `npm ci`, `npm run uji:api` (migrasi, seed, autentikasi, RBAC, BAYAR idempoten, penguncian stok, pembukuan turunan, impor 9C), `npm run uji:lokal` (regresi mode lokal) |

Uji integrasi menyalakan PostgreSQL tertanam (`embedded-postgres`) di direktori
sementara, jadi tidak butuh service database di runner. Tidak ada rahasia yang
disimpan di repo: seluruh kredensial uji dibuat di dalam skrip.

Untuk pipeline produksi sendiri, tambahkan langkah:

```bash
npm run db:migrate     # dengan DATABASE_URL dari secret CI/CD
npm run api:build
```

## 5. Operasional

- **Cadangan**: `pg_dump` harian, retensi 14 hari, uji pemulihan bulanan.
- **Pemantauan**: `GET /api/kesehatan` tiap menit; log server tanpa isi cookie.
- **Sesi**: kedaluwarsa 12 jam (`SESSION_JAM`); pengguna yang dinonaktifkan
  langsung kehilangan akses karena setiap permintaan memeriksa `users.aktif`.
- **Audit**: `audit_log` mencatat impor migrasi; pemotongan stok dapat
  ditelusuri lewat `stock_movements` (`ref_nota`).
- **Rollback data**: karena Pembukuan adalah view turunan nota, membatalkan
  satu nota cukup menghapus barisnya (kebijakan pembatalan belum termasuk
  cakupan tahap ini).

## 6. Belum termasuk cakupan

- Endpoint pembatalan nota, pengeluaran, dan piutang.
- Kelola pengguna dari UI (admin masih lewat seed/SQL).
- Reset demo di produksi: tombol `Reset Data Demo` hanya menyentuh data lokal
  browser; pembersihan data server belum disediakan.
