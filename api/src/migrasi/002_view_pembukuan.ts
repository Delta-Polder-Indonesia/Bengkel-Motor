/**
 * Migrasi 002: pandangan Pembukuan.
 *
 * Kas masuk dan arsip penjualan dibentuk dari nota, lalu digabung dengan
 * catatan manual lama (baris tanpa nota asal yang diimpor pada 9C). Karena
 * turunan, cetak ulang nota tidak pernah menambah baris kedua.
 *
 * PostgreSQL tidak mengenal `CREATE VIEW IF NOT EXISTS`, jadi view dibuat
 * dengan `CREATE OR REPLACE VIEW` (aman dijalankan ulang pada database baru).
 *
 * Kolom `asal` membedakan baris turunan nota (`nota`) dan baris manual
 * (`manual`) supaya lapisan aplikasi bisa mengisi keterangan tampilan tanpa
 * menebak.
 */
export const MIGRASI_002_VIEW_PEMBUKUAN = {
  id: "002_view_pembukuan",
  sql: `
CREATE OR REPLACE VIEW v_kas_masuk AS
SELECT
  t.nomor || '#part' AS id,
  'nota' AS asal,
  t.nomor AS nomor_nota,
  'Sparepart' AS kategori,
  t.tanggal AS tanggal,
  t.waktu AS waktu,
  t.subtotal AS nominal,
  t.mekanik_nama AS mekanik,
  '' AS keterangan
FROM transactions t
WHERE t.subtotal > 0
UNION ALL
SELECT
  t.nomor || '#jasa',
  'nota',
  t.nomor,
  'Jasa Servis',
  t.tanggal,
  t.waktu,
  t.jasa_servis,
  t.mekanik_nama,
  ''
FROM transactions t
WHERE t.jasa_servis > 0
UNION ALL
SELECT
  p.id,
  'manual',
  p.nomor_nota,
  p.kategori,
  p.tanggal,
  p.waktu,
  p.nominal,
  p.mekanik,
  p.keterangan
FROM pembukuan_manual p
WHERE p.jenis = 'kas_masuk';

CREATE OR REPLACE VIEW v_arsip_penjualan AS
SELECT
  t.nomor AS id,
  'nota' AS asal,
  t.nomor AS nomor_nota,
  t.tanggal AS tanggal,
  t.waktu AS waktu,
  t.mekanik_nama AS mekanik,
  t.total AS total,
  CASE WHEN t.jasa_servis > 0 THEN 'Servis' ELSE 'Sparepart' END AS kategori,
  '' AS keterangan
FROM transactions t
UNION ALL
SELECT
  p.id,
  'manual',
  p.nomor_nota,
  p.tanggal,
  p.waktu,
  p.mekanik,
  p.nominal,
  p.kategori,
  p.keterangan
FROM pembukuan_manual p
WHERE p.jenis = 'arsip';
`,
};
