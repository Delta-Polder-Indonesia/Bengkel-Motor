/**
 * Migrasi 001: skema awal basis data bengkel.
 *
 * Sumber kebenaran skema ada di sini, bukan di berkas `.sql` terpisah, supaya
 * migrasi ikut terbundel saat API dibangun dan bisa dijalankan pengujian tanpa
 * membaca sistem berkas.
 *
 * Aturan yang melekat pada skema:
 * - Bengkel bebas pajak dan tanpa diskon: total selalu subtotal + jasa servis.
 * - Stok hanya berubah lewat `stock_movements`, dan `parts.stock` tidak boleh
 *   negatif.
 * - Nomor nota unik per hari lewat tabel `nota_counters`.
 * - Pembukuan (kas masuk dan arsip) adalah turunan nota; baris lama tanpa nota
 *   asal disimpan di `pembukuan_manual`.
 *
 * Catatan portabilitas: kolom JSON disimpan sebagai `text` berisi JSON dan id
 * berupa `text` (diisi aplikasi), bukan `jsonb`/`uuid`, agar skema bisa diuji
 * dengan PostgreSQL tiruan tanpa ekstensi tambahan.
 */
export const MIGRASI_001_SKEMA_AWAL = {
  id: "001_skema_awal",
  sql: `
CREATE TABLE IF NOT EXISTS schema_migrations (
  id text PRIMARY KEY,
  diterapkan_pada timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  username text NOT NULL UNIQUE,
  nama text NOT NULL,
  peran text NOT NULL DEFAULT 'kasir' CHECK (peran IN ('admin', 'kasir')),
  password_hash text NOT NULL,
  aktif boolean NOT NULL DEFAULT true,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nama_bengkel text NOT NULL,
  alamat text NOT NULL DEFAULT '',
  kontak text NOT NULL DEFAULT '',
  ukuran_kertas text NOT NULL DEFAULT '80mm' CHECK (ukuran_kertas IN ('58mm', '80mm')),
  diperbarui_pada timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS parts (
  code text PRIMARY KEY,
  name text NOT NULL,
  merk text NOT NULL DEFAULT '',
  motor text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  price numeric NOT NULL DEFAULT 0 CHECK (price >= 0),
  rak text NOT NULL DEFAULT '',
  extra_cells text NOT NULL DEFAULT '{}',
  aktif boolean NOT NULL DEFAULT true,
  diperbarui_pada timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id bigserial PRIMARY KEY,
  part_code text NOT NULL REFERENCES parts(code),
  tipe text NOT NULL CHECK (tipe IN ('masuk', 'keluar', 'koreksi')),
  qty integer NOT NULL,
  stok_setelah integer NOT NULL CHECK (stok_setelah >= 0),
  ref_nota text,
  dibuat_oleh text,
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mechanics (
  id text PRIMARY KEY,
  nama text NOT NULL,
  spesialisasi text NOT NULL DEFAULT '',
  telepon text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Aktif' CHECK (status IN ('Aktif', 'Cuti')),
  komisi_jenis text NOT NULL DEFAULT 'persen' CHECK (komisi_jenis IN ('persen', 'nominal')),
  komisi_nilai numeric NOT NULL DEFAULT 10 CHECK (komisi_nilai >= 0),
  aktif boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS attendance (
  id text PRIMARY KEY,
  tanggal date NOT NULL,
  mekanik_id text NOT NULL REFERENCES mechanics(id),
  shift text NOT NULL CHECK (shift IN ('Pagi', 'Siang', 'Malam')),
  status text NOT NULL CHECK (status IN ('Hadir', 'Izin')),
  UNIQUE (tanggal, mekanik_id)
);

CREATE TABLE IF NOT EXISTS nota_counters (
  tanggal date PRIMARY KEY,
  urutan integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS transactions (
  nomor text PRIMARY KEY,
  tanggal date NOT NULL,
  waktu timestamptz NOT NULL DEFAULT now(),
  mekanik_id text REFERENCES mechanics(id),
  mekanik_nama text NOT NULL DEFAULT '',
  jasa_servis numeric NOT NULL DEFAULT 0 CHECK (jasa_servis >= 0),
  subtotal numeric NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  total numeric NOT NULL,
  tunai numeric NOT NULL,
  kembalian numeric NOT NULL,
  status text NOT NULL DEFAULT 'LUNAS' CHECK (status = 'LUNAS'),
  idempotency_key text NOT NULL UNIQUE,
  dibuat_oleh text,
  dibuat_pada timestamptz NOT NULL DEFAULT now(),
  CHECK (total = subtotal + jasa_servis),
  CHECK (tunai >= total),
  CHECK (kembalian = tunai - total)
);

CREATE TABLE IF NOT EXISTS transaction_items (
  id bigserial PRIMARY KEY,
  nomor text NOT NULL REFERENCES transactions(nomor) ON DELETE CASCADE,
  part_code text NOT NULL,
  nama text NOT NULL,
  satuan text NOT NULL DEFAULT 'pcs',
  harga numeric NOT NULL CHECK (harga >= 0),
  qty integer NOT NULL CHECK (qty > 0),
  subtotal numeric NOT NULL,
  CHECK (subtotal = harga * qty)
);

CREATE INDEX IF NOT EXISTS transaction_items_nomor ON transaction_items(nomor);

CREATE TABLE IF NOT EXISTS services (
  id text PRIMARY KEY,
  nopol text NOT NULL,
  motor text NOT NULL DEFAULT '',
  keluhan text NOT NULL DEFAULT '',
  mekanik_id text REFERENCES mechanics(id),
  mekanik_nama text NOT NULL DEFAULT '',
  estimasi numeric NOT NULL DEFAULT 0 CHECK (estimasi >= 0),
  status text NOT NULL DEFAULT 'Menunggu' CHECK (status IN ('Menunggu', 'Dikerjakan', 'Selesai')),
  dibuat_pada timestamptz NOT NULL DEFAULT now(),
  dikirim_pada timestamptz,
  transaction_nomor text UNIQUE REFERENCES transactions(nomor)
);

CREATE TABLE IF NOT EXISTS pembukuan_manual (
  id text PRIMARY KEY,
  jenis text NOT NULL CHECK (jenis IN ('kas_masuk', 'arsip')),
  nomor_nota text NOT NULL DEFAULT '',
  kategori text NOT NULL DEFAULT '',
  tanggal date,
  jam text NOT NULL DEFAULT '',
  waktu timestamptz,
  keterangan text NOT NULL DEFAULT '',
  mekanik text NOT NULL DEFAULT '',
  nominal numeric NOT NULL DEFAULT 0 CHECK (nominal >= 0),
  sumber text NOT NULL DEFAULT 'impor-lokal',
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id bigserial PRIMARY KEY,
  user_id text,
  aksi text NOT NULL,
  entitas text NOT NULL,
  entitas_id text NOT NULL DEFAULT '',
  detail text NOT NULL DEFAULT '{}',
  dibuat_pada timestamptz NOT NULL DEFAULT now()
);
`,
};

/**
 * Migrasi 002: pandangan Pembukuan.
 *
 * Kas masuk dan arsip penjualan dibentuk dari nota, lalu digabung dengan
 * catatan manual lama. Karena turunan, cetak ulang nota tidak pernah
 * menambah baris kedua.
 */
export const MIGRASI_002_VIEW_PEMBUKUAN = {
  id: "002_view_pembukuan",
  sql: `
CREATE VIEW IF NOT EXISTS v_kas_masuk AS
SELECT
  t.nomor || '#part' AS id,
  t.nomor AS nomor_nota,
  'kas_masuk' AS jenis,
  'Sparepart' AS kategori,
  t.tanggal AS tanggal,
  t.waktu AS waktu,
  t.subtotal AS nominal,
  t.mekanik_nama AS mekanik,
  'nota' AS sumber
FROM transactions t
WHERE t.subtotal > 0
UNION ALL
SELECT
  t.nomor || '#jasa',
  t.nomor,
  'kas_masuk',
  'Jasa Servis',
  t.tanggal,
  t.waktu,
  t.jasa_servis,
  t.mekanik_nama,
  'nota'
FROM transactions t
WHERE t.jasa_servis > 0
UNION ALL
SELECT
  p.id,
  p.nomor_nota,
  'kas_masuk',
  p.kategori,
  p.tanggal,
  p.waktu,
  p.nominal,
  p.mekanik,
  p.sumber
FROM pembukuan_manual p
WHERE p.jenis = 'kas_masuk';

CREATE VIEW IF NOT EXISTS v_arsip_penjualan AS
SELECT
  t.nomor AS id,
  t.tanggal AS tanggal,
  t.waktu AS waktu,
  t.mekanik_nama AS mekanik,
  t.total AS total,
  'nota' AS sumber
FROM transactions t
UNION ALL
SELECT
  p.id,
  p.tanggal,
  p.waktu,
  p.mekanik,
  p.nominal,
  p.sumber
FROM pembukuan_manual p
WHERE p.jenis = 'arsip';
`,
};
