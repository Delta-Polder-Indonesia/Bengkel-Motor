/**
 * Uji integrasi API Tahap 9 (9B-9E) memakai PostgreSQL tertanam.
 *
 * Jalankan dengan `npm run uji:api`. Skrip menyalakan PostgreSQL sementara di
 * direktori /tmp, menerapkan migrasi, mengisi seed, lalu menguji autentikasi,
 * hak akses, BAYAR idempoten, penguncian stok, pembukuan turunan, dan impor
 * 9C lewat `app.inject()` tanpa membuka port jaringan.
 *
 * Butuh `embedded-postgres` (devDependency) dan `jsdom` tidak dipakai di sini.
 */
import { rmSync } from "node:fs";
import EmbeddedPostgres from "embedded-postgres";
import { createServer } from "vite";

/**
 * Menghentikan PostgreSQL tertanam, juga saat skrip gagal.
 *
 * Tidak memakai `pkill`: pola apa pun pada `pkill -f` ikut cocok dengan proses
 * shell yang menjalankannya, sehingga pengujian bisa mematikan shell CI.
 */
let pgMenyala = false;
/**
 * Penanda bahwa pengujian sedang menutup diri. Galat koneksi yang muncul
 * setelah ini (mis. "terminating connection due to administrator command"
 * saat PostgreSQL dimatikan) bukan kegagalan skenario.
 */
let sedangBerhenti = false;
async function hentikanPostgres() {
  if (!pgMenyala) return;
  pgMenyala = false;
  sedangBerhenti = true;
  try {
    await pg.stop();
  } catch {
    // sudah berhenti
  }
}

process.on("SIGINT", () => {
  void hentikanPostgres().finally(() => process.exit(130));
});

const PORT = 55000 + Math.floor(Math.random() * 400);
const DB = "bengkel_uji";
// Direktori data unik per proses supaya sisa pengujian sebelumnya tidak
// membuat initdb gagal ("directory exists but is not empty").
const DATADIR = `/tmp/pgdata-bengkel-uji-${process.pid}`;
const pg = new EmbeddedPostgres({
  databaseDir: DATADIR,
  user: "bengkel",
  password: "bengkel",
  port: PORT,
  persistent: false,
});

try {
  await pg.initialise();
  console.log("langkah: initialise ok");
  await pg.start();
  pgMenyala = true;
  console.log("langkah: start ok");
  await pg.createDatabase(DB);
  console.log("langkah: createDatabase ok");
} catch (galat) {
  console.error("galat boot:", galat && galat.message ? galat.message : galat, galat);
  await hentikanPostgres();
  process.exit(2);
}

const databaseUrl = `postgres://bengkel:bengkel@localhost:${PORT}/${DB}`;

const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

const modPool = await vite.ssrLoadModule("/api/src/db/pool.ts");
const modMigrasi = await vite.ssrLoadModule("/api/src/db/migrasi.ts");
const modEnv = await vite.ssrLoadModule("/api/src/env.ts");
const modApp = await vite.ssrLoadModule("/api/src/app.ts");
const modSeed = await vite.ssrLoadModule("/api/src/seed.ts");
const modKripto = await vite.ssrLoadModule("/api/src/domain/kripto.ts");
const modImpor = await vite.ssrLoadModule("/api/src/domain/impor.ts");

const db = modPool.buatBasisDataPg({ connectionString: databaseUrl });

const hasil = [];
process.on("uncaughtException", async (galat) => {
  if (sedangBerhenti) {
    console.error("catatan: galat koneksi setelah shutdown diabaikan:", galat?.message ?? galat);
    return;
  }
  await hentikanPostgres();
  console.error("GAGAL:", galat?.stack ?? galat);
  console.table(hasil.map((b) => ({ skenario: b.skenario, hasil: JSON.stringify(b.hasil) })));
  process.exit(1);
});
process.on("unhandledRejection", async (galat) => {
  if (sedangBerhenti) {
    console.error("catatan: promise ditolak setelah shutdown diabaikan:", galat?.message ?? galat);
    return;
  }
  await hentikanPostgres();
  console.error("GAGAL (promise):", galat?.stack ?? galat);
  console.table(hasil.map((b) => ({ skenario: b.skenario, hasil: JSON.stringify(b.hasil) })));
  process.exit(1);
});
const catat = (nama, nilai) => hasil.push({ skenario: nama, hasil: nilai });
const j = (nilai) => JSON.stringify(nilai);

// ---------- 9B: migrasi + seed ----------
const migrasi1 = await modMigrasi.jalankanMigrasi(db);
catat("9B migrasi pertama", migrasi1);
const migrasi2 = await modMigrasi.jalankanMigrasi(db);
catat("9B migrasi kedua (idempoten)", migrasi2);

const tabel = await db.query(
  `SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' ORDER BY table_name`,
);
catat(
  "9B tabel",
  tabel.map((t) => t.table_name).join(", "),
);

const env = modEnv.bacaLingkungan({
  NODE_ENV: "test",
  DATABASE_URL: databaseUrl,
  SESSION_SECRET: "kunci-uji-tahap-sembilan-yang-panjang-32",
  APP_ORIGIN: "http://localhost:5173",
  SEED_ADMIN_USERNAME: "admin",
  SEED_ADMIN_PASSWORD: "admin12345",
  ALLOW_DEMO_RESET: "false",
});

const seedHasil = await modSeed.seed(db, env);
catat("9B seed", {
  adminDibuat: seedHasil.adminDibuat,
  parts: seedHasil.ringkasan.jumlah.parts,
  mekanik: seedHasil.ringkasan.jumlah.mechanics,
});
const settingsAwal = await db.query(
  "SELECT nama_bengkel, ukuran_kertas FROM settings",
);
catat("9B settings awal", settingsAwal);

// ---------- 9D/9E: app + sesi ----------
const app = modApp.buatApp({ db, lingkungan: env });
await app.ready();

const masuk = (payload, cookie) =>
  app.inject({
    method: "POST",
    url: "/api/auth/masuk",
    payload,
    headers: cookie ? { cookie } : {},
  });

const salah = await masuk({ username: "admin", sandi: "salah" });
catat("9E masuk sandi salah", { status: salah.statusCode, kode: salah.json().kode });

const benar = await masuk({ username: "admin", sandi: "admin12345" });
const cookieAdmin = String(benar.headers["set-cookie"] ?? "").split(";")[0];
catat("9E cookie sesi", {
  status: benar.statusCode,
  httpOnly: /HttpOnly/.test(String(benar.headers["set-cookie"])),
  sameSite: /SameSite=Lax/.test(String(benar.headers["set-cookie"])),
  secure: /Secure/.test(String(benar.headers["set-cookie"])),
  hasToken: cookieAdmin.startsWith("sesi_bengkel="),
});

const tanpaSesi = await app.inject({ method: "GET", url: "/api/stok" });
catat("9E tanpa sesi", { status: tanpaSesi.statusCode, kode: tanpaSesi.json().kode });

const me = await app.inject({
  method: "GET",
  url: "/api/auth/me",
  headers: { cookie: cookieAdmin },
});
catat("9E /auth/me", me.json());

// kasir
await db.query(
  `INSERT INTO users (id, username, nama, peran, password_hash)
   VALUES ('u-kasir', 'kasir1', 'Kasir Satu', 'kasir', $1)`,
  [modKripto.hashSandi("kasir12345")],
);
const masukKasir = await masuk({ username: "kasir1", sandi: "kasir12345" });
const cookieKasir = String(masukKasir.headers["set-cookie"] ?? "").split(";")[0];
catat("9E peran kasir", masukKasir.json().pengguna.peran);

const kasirStok = await app.inject({
  method: "PUT",
  url: "/api/stok",
  headers: { cookie: cookieKasir },
  payload: { parts: [{ code: "X", name: "X", stock: 1, price: 1 }] },
});
catat("9E kasir ubah stok", { status: kasirStok.statusCode, kode: kasirStok.json().kode });

const adminStokJual = await app.inject({
  method: "GET",
  url: "/api/stok",
  headers: { cookie: cookieAdmin },
});
const stokJson = adminStokJual.json();
const partAki = stokJson.parts.find((p) => p.name === "Aki Kering GTZ5S MF");
catat("9D GET /stok", {
  status: adminStokJual.statusCode,
  jumlahPart: stokJson.parts.length,
  contoh: partAki && { code: partAki.code, stok: partAki.stock, harga: partAki.price },
  beranda: stokJson.beranda.barang.length,
});

// ---------- 9D: BAYAR ----------
const mekanik = await db.query("SELECT id, nama FROM mechanics ORDER BY id LIMIT 1");
const kunci1 = "uji-bayar-0001";
const bayar1 = await app.inject({
  method: "POST",
  url: "/api/transactions",
  headers: { cookie: cookieKasir, "idempotency-key": kunci1 },
  payload: {
    items: [{ part_code: partAki.code, qty: 2 }],
    mekanikId: mekanik[0]?.id ?? null,
    jasaServis: 15000,
    tunai: 500000,
    idempotencyKey: kunci1,
  },
});
const nota1 = bayar1.json();
catat("9D BAYAR pertama", {
  status: bayar1.statusCode,
  nomor: nota1.nota?.nomor,
  subtotal: nota1.nota?.subtotal,
  jasa: nota1.nota?.jasaServis,
  total: nota1.nota?.total,
  kembalian: nota1.nota?.kembalian,
  mekanik: nota1.nota?.mekanik,
  ulang: nota1.ulang,
  stokSetelah: nota1.stok,
});

const bayarUlang = await app.inject({
  method: "POST",
  url: "/api/transactions",
  headers: { cookie: cookieKasir, "idempotency-key": kunci1 },
  payload: {
    items: [{ part_code: partAki.code, qty: 2 }],
    jasaServis: 15000,
    tunai: 500000,
    idempotencyKey: kunci1,
  },
});
catat("9D BAYAR ulang (idempoten)", {
  status: bayarUlang.statusCode,
  nomor: bayarUlang.json().nota?.nomor,
  ulang: bayarUlang.json().ulang,
  stok: bayarUlang.json().stok,
});

const stokSetelah = await db.query("SELECT stock FROM parts WHERE code = $1", [
  partAki.code,
]);
catat("9D stok setelah dua permintaan", stokSetelah[0]);

const gerak = await db.query(
  "SELECT part_code, tipe, qty, stok_setelah, ref_nota FROM stock_movements WHERE ref_nota IS NOT NULL",
);
catat("9D stock_movements", gerak);

const kunci2 = "uji-bayar-0002";
const bayar2 = await app.inject({
  method: "POST",
  url: "/api/transactions",
  headers: { cookie: cookieKasir, "idempotency-key": kunci2 },
  payload: {
    items: [{ part_code: partAki.code, qty: 1 }],
    jasaServis: 0,
    tunai: 500000,
    idempotencyKey: kunci2,
  },
});
catat("9D nomor nota berurutan", {
  status: bayar2.statusCode,
  nomor: bayar2.json().nota?.nomor,
});

const stokKurang = await app.inject({
  method: "POST",
  url: "/api/transactions",
  headers: { cookie: cookieKasir, "idempotency-key": "uji-bayar-0003" },
  payload: {
    items: [{ part_code: partAki.code, qty: 9999 }],
    jasaServis: 0,
    tunai: 99999999,
    idempotencyKey: "uji-bayar-0003",
  },
});
catat("9D stok tidak cukup", {
  status: stokKurang.statusCode,
  kode: stokKurang.json().kode,
  pesan: stokKurang.json().pesan,
});

const hargaKlien = await app.inject({
  method: "POST",
  url: "/api/transactions",
  headers: { cookie: cookieKasir, "idempotency-key": "uji-bayar-0004" },
  payload: {
    items: [{ part_code: partAki.code, qty: 1, harga: 1 }],
    jasaServis: 0,
    tunai: 1000000,
    idempotencyKey: "uji-bayar-0004",
  },
});
catat("9D harga dari server (bukan klien)", {
  status: hargaKlien.statusCode,
  subtotal: hargaKlien.json().nota?.subtotal,
  hargaBaris: hargaKlien.json().nota?.items?.[0]?.harga,
});

const paralel = await Promise.all(
  Array.from({ length: 5 }, () =>
    app.inject({
      method: "POST",
      url: "/api/transactions",
      headers: { cookie: cookieKasir, "idempotency-key": "uji-bayar-paralel" },
      payload: {
        items: [{ part_code: partAki.code, qty: 1 }],
        jasaServis: 0,
        tunai: 1000000,
        idempotencyKey: "uji-bayar-paralel",
      },
    }),
  ),
);
const nomorParalel = paralel.map((r) => r.json().nota?.nomor);
const stokParalel = await db.query("SELECT stock FROM parts WHERE code = $1", [
  partAki.code,
]);
catat("9D lima permintaan paralel satu kunci", {
  status: paralel.map((r) => r.statusCode).join(","),
  nomorUnik: [...new Set(nomorParalel)],
  jumlahNota: (
    await db.query("SELECT count(*) AS n FROM transactions WHERE idempotency_key = 'uji-bayar-paralel'")
  )[0].n,
  stok: stokParalel[0].stock,
});

// ---------- 9D: pembukuan turunan ----------
const pembukuan = await app.inject({
  method: "GET",
  url: "/api/pembukuan",
  headers: { cookie: cookieKasir },
});
const isiPembukuan = pembukuan.json();
catat("9D pembukuan turunan nota", {
  status: pembukuan.statusCode,
  kasMasuk: isiPembukuan.kasMasuk?.length,
  arsip: isiPembukuan.arsip?.length,
  contohKas: isiPembukuan.kasMasuk?.[0],
  jamFormat: isiPembukuan.kasMasuk?.every((k) => /^\d{2}:\d{2}$/.test(k.jam)),
  contohArsip: isiPembukuan.arsip?.[0],
});
const tulisPembukuan = await app.inject({
  method: "PUT",
  url: "/api/pembukuan",
  headers: { cookie: cookieAdmin },
  payload: { kasMasuk: [], arsip: [] },
});
catat("9D pembukuan hanya baca", {
  status: tulisPembukuan.statusCode,
  kode: tulisPembukuan.json().kode,
});

// ---------- 9D: sistem + mekanik + servis ----------
const kesehatan = await app.inject({ method: "GET", url: "/api/kesehatan" });
catat("9D kesehatan", { status: kesehatan.statusCode, ok: kesehatan.json().ok });

const riwayat = await app.inject({
  method: "GET",
  url: "/api/transaksi",
  headers: { cookie: cookieKasir },
});
catat("9D GET /transaksi", {
  status: riwayat.statusCode,
  jumlah: riwayat.json().nota?.length,
  nomor: riwayat.json().nota?.map((n) => n.nomor),
  notaPertama: riwayat.json().nota?.at(-1)?.nomor,
});

const mekanikPut = await app.inject({
  method: "PUT",
  url: "/api/mekanik",
  headers: { cookie: cookieAdmin },
  payload: {
    mekanik: [
      {
        id: "MK-77",
        nama: "Mekanik Uji",
        spesialisasi: "Kelistrikan",
        telepon: "0800",
        status: "Aktif",
        tarif: { jenis: "persen", nilai: 12 },
      },
    ],
    absensi: [
      {
        id: "2027-01-01#MK-77",
        tanggal: "2027-01-01",
        mekanikId: "MK-77",
        shift: "Siang",
        status: "Hadir",
      },
    ],
  },
});
const mekanikGet = await app.inject({
  method: "GET",
  url: "/api/mekanik",
  headers: { cookie: cookieKasir },
});
catat("9D mekanik", {
  status: mekanikPut.statusCode,
  mekanik: mekanikGet.json().mekanik?.length,
  adaMK77: mekanikGet.json().mekanik?.some((m) => m.id === "MK-77"),
  absensi: mekanikGet.json().absensi,
});

const sistemPut = await app.inject({
  method: "PUT",
  url: "/api/sistem",
  headers: { cookie: cookieAdmin },
  payload: {
    pengaturan: {
      profil: { nama: "Bengkel Server", alamat: "Jl. Uji 9", kontak: "0812" },
      ukuranKertas: "58mm",
    },
  },
});
const sistemGet = await app.inject({
  method: "GET",
  url: "/api/sistem",
  headers: { cookie: cookieKasir },
});
catat("9D sistem", {
  status: sistemPut.statusCode,
  isi: sistemGet.json().pengaturan,
});
const sistemKasir = await app.inject({
  method: "PUT",
  url: "/api/sistem",
  headers: { cookie: cookieKasir },
  payload: { pengaturan: { profil: { nama: "X" }, ukuranKertas: "80mm" } },
});
catat("9E kasir ubah profil", {
  status: sistemKasir.statusCode,
  kode: sistemKasir.json().kode,
});

const servisPut = await app.inject({
  method: "PUT",
  url: "/api/servis",
  headers: { cookie: cookieKasir },
  payload: {
    antrian: [
      {
        id: "SRV-01",
        nopol: "BK 1 AA",
        motor: "Vario",
        keluhan: "Servis",
        mekanik: mekanik[0]?.nama ?? "",
        estimasi: 50000,
        status: "Menunggu",
        dibuatPada: new Date().toISOString(),
      },
    ],
  },
});
const servisGet = await app.inject({
  method: "GET",
  url: "/api/servis",
  headers: { cookie: cookieKasir },
});
catat("9D servis", {
  status: servisPut.statusCode,
  antrian: servisGet.json().antrian,
});

// ---------- 9C: impor ----------
const payloadImpor = {
  sistem: {
    versi: 1,
    disimpanPada: "2027-01-01T00:00:00.000Z",
    pengaturan: {
      profil: { nama: "Bengkel Impor", alamat: "Jl. Impor", kontak: "0800" },
      ukuranKertas: "80mm",
    },
  },
  stok: {
    versi: 1,
    disimpanPada: "2027-01-01T00:00:00.000Z",
    parts: [
      { code: "SP-900", name: "Busi Impor", category: "Kelistrikan", stock: 5, price: "25000", rak: "B2" },
      { code: "SP-901", name: "Oli Impor", category: "Pelumas", stock: 0, price: "60000", rak: "B3" },
    ],
  },
  transaksi: {
    versi: 1,
    disimpanPada: "2027-01-01T00:00:00.000Z",
    nota: [
      {
        nomor: "TRX-20261231-0001",
        tanggal: "2026-12-31",
        waktu: "2026-12-31T03:00:00.000Z",
        items: [{ kode: "SP-900", nama: "Busi Impor", satuan: "pcs", harga: 25000, qty: 1, subtotal: 25000 }],
        mekanik: "Budi Santoso",
        jasaServis: 10000,
        subtotal: 25000,
        total: 35000,
        tunai: 50000,
        kembalian: 15000,
        status: "LUNAS",
      },
    ],
  },
  pembukuan: {
    versi: 1,
    disimpanPada: "2027-01-01T00:00:00.000Z",
    kasMasuk: [
      {
        id: "TRX-20261231-0001#part",
        nomorNota: "TRX-20261231-0001",
        kategori: "Sparepart",
        tanggal: "2026-12-31",
        jam: "10:00",
        waktu: "2026-12-31T03:00:00.000Z",
        keterangan: "1 jenis barang, 1 pcs",
        mekanik: "Budi Santoso",
        nominal: 25000,
      },
      {
        id: "LAMA-001",
        nomorNota: "",
        kategori: "Sparepart",
        tanggal: "2026-12-01",
        jam: "09:00",
        waktu: "2026-12-01T02:00:00.000Z",
        keterangan: "Catatan lama tanpa nota",
        mekanik: "Andi",
        nominal: 75000,
      },
      {
        id: "LAMA-002",
        nomorNota: "",
        kategori: "Jasa Servis",
        tanggal: "2026-12-02",
        jam: "10:00",
        waktu: "2026-12-02T03:00:00.000Z",
        keterangan: "Nominal negatif",
        mekanik: "Andi",
        nominal: -1000,
      },
      {
        id: "LAMA-003",
        nomorNota: "",
        kategori: "Sparepart",
        tanggal: "2026-02-31",
        jam: "10:00",
        waktu: "2026-02-31T03:00:00.000Z",
        keterangan: "Tanggal tidak sah",
        mekanik: "Andi",
        nominal: 5000,
      },
    ],
    arsip: [
      {
        id: "INV-LAMA-01",
        date: "2026-12-03",
        time: "11:00",
        motor: "-",
        category: "Servis",
        item: "Arsip lama tanpa nota",
        qty: 1,
        mechanic: "Andi",
        total: 120000,
      },
    ],
  },
  mekanik: {
    versi: 1,
    disimpanPada: "2027-01-01T00:00:00.000Z",
    mekanik: [
      {
        id: "MK-90",
        nama: "Mekanik Impor",
        spesialisasi: "Mesin",
        telepon: "0812",
        status: "Aktif",
        tarif: { jenis: "nominal", nilai: 5000 },
      },
    ],
    absensi: [
      { id: "2026-12-31#MK-90", tanggal: "2026-12-31", mekanikId: "MK-90", shift: "Pagi", status: "Hadir" },
    ],
  },
  servis: {
    versi: 1,
    disimpanPada: "2027-01-01T00:00:00.000Z",
    antrian: [
      {
        id: "SRV-90",
        nopol: "BK 9 ZZ",
        motor: "Beat",
        keluhan: "Servis",
        mekanik: "Mekanik Impor",
        estimasi: 40000,
        status: "Dikerjakan",
        dibuatPada: "2026-12-31T02:00:00.000Z",
      },
    ],
  },
};

const impor1 = await app.inject({
  method: "POST",
  url: "/api/migrasi/impor",
  headers: { cookie: cookieAdmin },
  payload: payloadImpor,
});
catat("9C impor pertama", {
  status: impor1.statusCode,
  jumlah: impor1.json().ringkasan?.jumlah,
  peringatan: impor1.json().ringkasan?.peringatan,
});

const impor2 = await app.inject({
  method: "POST",
  url: "/api/migrasi/impor",
  headers: { cookie: cookieAdmin },
  payload: payloadImpor,
});
catat("9C impor kedua (idempoten)", {
  status: impor2.statusCode,
  jumlah: impor2.json().ringkasan?.jumlah,
});

catat("9C pembukuan_manual", await db.query(
  "SELECT id, jenis, kategori, nominal FROM pembukuan_manual ORDER BY id",
));
catat("9C gerakan stok hasil impor", await db.query(
  "SELECT part_code, tipe, qty, stok_setelah FROM stock_movements WHERE part_code LIKE 'SP-9%' ORDER BY id",
));
catat("9C nota hasil impor", await db.query(
  "SELECT nomor, total, idempotency_key FROM transactions WHERE nomor LIKE 'TRX-20261231%'",
));
catat("9C penghitung nota", await db.query(
  "SELECT to_char(tanggal, 'YYYY-MM-DD') AS tanggal, urutan FROM nota_counters ORDER BY tanggal",
));

const imporKasir = await app.inject({
  method: "POST",
  url: "/api/migrasi/impor",
  headers: { cookie: cookieKasir },
  payload: {},
});
catat("9C impor oleh kasir", {
  status: imporKasir.statusCode,
  kode: imporKasir.json().kode,
});

// klasifikasi murni
catat(
  "9C klasifikasi murni",
  j(
    modImpor.klasifikasiPembukuan(
      [
        { id: "TRX-20261231-0001#part", nomorNota: "TRX-20261231-0001", nominal: 1, tanggal: "2026-12-31" },
        { id: "X", nomorNota: "", nominal: -5, tanggal: "2026-12-31" },
        { id: "Y", nomorNota: "", nominal: 5, tanggal: "2026-13-01" },
        { id: "Z", nomorNota: "", nominal: 5, tanggal: "2026-12-05" },
      ],
      [{ id: "INV-1", total: 10, date: "2026-12-05" }],
      new Set(["TRX-20261231-0001"]),
    ),
  ),
);

// ---------- ringkasan akhir ----------
catat("9D audit_log", await db.query(
  "SELECT aksi, entitas FROM audit_log ORDER BY id",
));
catat("jumlah nota total", await db.query("SELECT count(*) AS n FROM transactions"));

console.table(
  hasil.map((baris) => ({
    skenario: baris.skenario,
    hasil:
      typeof baris.hasil === "string" ? baris.hasil : JSON.stringify(baris.hasil),
  })),
);

await app.close();
await vite.close();
// Tutup kumpulan koneksi lebih dulu, beri waktu soket klien selesai, baru
// matikan PostgreSQL. Tanpa jeda ini, klien yang belum menutup soket bisa
// memunculkan galat "terminating connection" saat server berhenti.
await db.tutup();
await new Promise((selesai) => setTimeout(selesai, 150));
await hentikanPostgres();
rmSync(DATADIR, { recursive: true, force: true });
process.exitCode = 0;
