/**
 * Potret data per domain untuk mode server.
 *
 * Bentuk balasannya sama dengan simpanan localStorage Tahap 1-8, sehingga
 * klien yang pindah mode tidak perlu mengubah pembacaan state. State tampilan
 * murni (draft area kerja, kolom tambahan, urutan baris) tidak ikut disimpan
 * server; nilainya dikosongkan agar tidak menimpa data Beranda.
 */
import type { BarangBeranda, BerandaColumn } from "../../../src/data/beranda";
import {
  KOLOM_BERANDA_AWAL,
  petakanStockKeBeranda,
} from "../../../src/data/beranda";
import type { AbsensiShift, MekanikBengkel } from "../../../src/data/mekanik";
import type { AntrianServis } from "../../../src/data/servis";
import type { PengaturanSistem } from "../../../src/data/sistem";
import type { Part, PartOrder } from "../../../src/data/tabelbase";
import type { BasisData, Db } from "../db/jenis";
import { parseHarga } from "./angka";
import { galatValidasi } from "./galat";

export interface IsiStok {
  parts: Part[];
  orders: PartOrder[];
  skemaAreaKerja: never[];
  partsTerbit: Part[];
  skemaTerbit: never[];
  beranda: { columns: BerandaColumn[]; barang: BarangBeranda[] };
}

interface BarisPart {
  code: string;
  name: string;
  merk: string;
  motor: string;
  category: string;
  stock: string | number;
  price: string | number;
  rak: string;
  extra_cells: string;
}

function kePart(baris: BarisPart): Part {
  const part: Part = {
    code: baris.code,
    name: baris.name,
    merk: baris.merk,
    motor: baris.motor,
    category: baris.category,
    stock: Number(baris.stock),
    price: String(Number(baris.price)),
    rak: baris.rak,
  };
  if (baris.extra_cells && baris.extra_cells !== "{}") {
    try {
      part.extraCells = JSON.parse(baris.extra_cells) as Record<string, string>;
    } catch {
      part.extraCells = {};
    }
  }
  return part;
}

/** Stok barang beserta tampilan Beranda yang diturunkan darinya. */
export async function bacaStok(db: Db): Promise<IsiStok> {
  const baris = await db.query<BarisPart>(
    `SELECT code, name, merk, motor, category, stock, price, rak, extra_cells
       FROM parts WHERE aktif = true ORDER BY code`,
  );
  const parts = baris.map(kePart);
  const columns = KOLOM_BERANDA_AWAL;
  return {
    parts,
    orders: [],
    skemaAreaKerja: [],
    partsTerbit: parts.map((part) => ({ ...part })),
    skemaTerbit: [],
    beranda: { columns, barang: petakanStockKeBeranda(parts, columns) },
  };
}

/**
 * Menyimpan master barang: baris baru diunggah, baris lama diperbarui.
 * Selisih stok dicatat sebagai pergerakan `koreksi` supaya jejaknya tetap ada.
 */
export async function simpanStok(
  db: BasisData,
  isi: { parts: Part[] },
  dibuatOleh: string | null,
): Promise<IsiStok> {
  for (const part of isi.parts) {
    const kode = part.code?.trim();
    const nama = part.name?.trim();
    if (!kode || !nama) {
      throw galatValidasi("Kode dan nama barang wajib diisi.");
    }
    const stok = Math.floor(Number(part.stock));
    const harga = parseHarga(part.price);
    if (!Number.isFinite(stok) || stok < 0) {
      throw galatValidasi(`Stok ${nama} tidak boleh negatif.`);
    }
    if (!Number.isFinite(harga) || harga < 0) {
      throw galatValidasi(`Harga ${nama} tidak boleh negatif.`);
    }

    await db.transaksi(async (tx) => {
      const lama = await tx.query<{ stock: string | number }>(
        "SELECT stock FROM parts WHERE code = $1 FOR UPDATE",
        [kode],
      );
      await tx.query(
        `INSERT INTO parts (code, name, merk, motor, category, stock, price, rak, extra_cells)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (code) DO UPDATE SET
           name = excluded.name,
           merk = excluded.merk,
           motor = excluded.motor,
           category = excluded.category,
           stock = excluded.stock,
           price = excluded.price,
           rak = excluded.rak,
           extra_cells = excluded.extra_cells,
           diperbarui_pada = now()`,
        [
          kode,
          nama,
          part.merk ?? "",
          part.motor ?? "",
          part.category ?? "",
          stok,
          harga,
          part.rak ?? "",
          JSON.stringify(part.extraCells ?? {}),
        ],
      );
      const stokLama = lama[0] ? Number(lama[0].stock) : 0;
      const selisih = stok - stokLama;
      if (selisih !== 0) {
        await tx.query(
          `INSERT INTO stock_movements
             (part_code, tipe, qty, stok_setelah, ref_nota, dibuat_oleh)
           VALUES ($1, 'koreksi', $2, $3, NULL, $4)`,
          [kode, selisih, stok, dibuatOleh],
        );
      }
    });
  }
  return bacaStok(db);
}

/** Daftar mekanik dan absensi shift. */
export async function bacaMekanik(
  db: Db,
): Promise<{ mekanik: MekanikBengkel[]; absensi: AbsensiShift[] }> {
  const mekanik = await db.query<{
    id: string;
    nama: string;
    spesialisasi: string;
    telepon: string;
    status: string;
    komisi_jenis: string;
    komisi_nilai: string | number;
  }>(
    `SELECT id, nama, spesialisasi, telepon, status, komisi_jenis, komisi_nilai
       FROM mechanics ORDER BY id`,
  );
  const absensi = await db.query<{
    id: string;
    tanggal: string | Date;
    mekanik_id: string;
    shift: string;
    status: string;
  }>(
    `SELECT id, to_char(tanggal, 'YYYY-MM-DD') AS tanggal, mekanik_id, shift, status
       FROM attendance ORDER BY tanggal, mekanik_id`,
  );

  return {
    mekanik: mekanik.map((baris) => ({
      id: baris.id,
      nama: baris.nama,
      spesialisasi: baris.spesialisasi,
      telepon: baris.telepon,
      status: baris.status === "Cuti" ? "Cuti" : "Aktif",
      tarif: {
        jenis: baris.komisi_jenis === "nominal" ? "nominal" : "persen",
        nilai: Number(baris.komisi_nilai),
      },
    })),
    absensi: absensi.map((baris) => ({
      id: baris.id,
      tanggal: String(baris.tanggal).slice(0, 10),
      mekanikId: baris.mekanik_id,
      shift:
        baris.shift === "Pagi" || baris.shift === "Malam" ? baris.shift : "Siang",
      status: baris.status === "Izin" ? "Izin" : "Hadir",
    })),
  };
}

/** Menyimpan mekanik dan absensi; baris yang dihapus di klien ikut dihapus. */
export async function simpanMekanik(
  db: BasisData,
  isi: { mekanik: MekanikBengkel[]; absensi: AbsensiShift[] },
): Promise<{ mekanik: MekanikBengkel[]; absensi: AbsensiShift[] }> {
  for (const item of isi.mekanik) {
    const id = item.id?.trim();
    if (!id || !item.nama?.trim()) {
      throw galatValidasi("Kode dan nama mekanik wajib diisi.");
    }
    await db.query(
      `INSERT INTO mechanics (id, nama, spesialisasi, telepon, status, komisi_jenis, komisi_nilai)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         nama = excluded.nama,
         spesialisasi = excluded.spesialisasi,
         telepon = excluded.telepon,
         status = excluded.status,
         komisi_jenis = excluded.komisi_jenis,
         komisi_nilai = excluded.komisi_nilai`,
      [
        id,
        item.nama,
        item.spesialisasi ?? "",
        item.telepon ?? "",
        item.status === "Cuti" ? "Cuti" : "Aktif",
        item.tarif?.jenis === "nominal" ? "nominal" : "persen",
        Math.max(0, Number(item.tarif?.nilai) || 0),
      ],
    );
  }

  for (const absen of isi.absensi) {
    const tanggal = String(absen.tanggal ?? "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
      throw galatValidasi("Tanggal absensi tidak sah.");
    }
    await db.query(
      `INSERT INTO attendance (id, tanggal, mekanik_id, shift, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (tanggal, mekanik_id) DO UPDATE SET
         shift = excluded.shift, status = excluded.status`,
      [
        absen.id || `${tanggal}#${absen.mekanikId}`,
        tanggal,
        absen.mekanikId,
        absen.shift,
        absen.status,
      ],
    );
  }

  return bacaMekanik(db);
}

/** Antrian servis. */
export async function bacaServis(
  db: Db,
): Promise<{ antrian: AntrianServis[] }> {
  const baris = await db.query<{
    id: string;
    nopol: string;
    motor: string;
    keluhan: string;
    mekanik_nama: string;
    estimasi: string | number;
    status: string;
    dibuat_pada: Date | string;
    dikirim_pada: Date | string | null;
  }>(
    `SELECT id, nopol, motor, keluhan, mekanik_nama, estimasi, status,
            dibuat_pada, dikirim_pada
       FROM services ORDER BY id`,
  );
  return {
    antrian: baris.map((item) => {
      const antrian: AntrianServis = {
        id: item.id,
        nopol: item.nopol,
        motor: item.motor,
        keluhan: item.keluhan,
        mekanik: item.mekanik_nama,
        estimasi: Number(item.estimasi),
        status:
          item.status === "Dikerjakan" || item.status === "Selesai"
            ? item.status
            : "Menunggu",
        dibuatPada: new Date(item.dibuat_pada).toISOString(),
      };
      if (item.dikirim_pada) {
        antrian.dikirimPada = new Date(item.dikirim_pada).toISOString();
      }
      return antrian;
    }),
  };
}

/** Menyimpan antrian servis (tambah, ubah status, tandai terkirim). */
export async function simpanServis(
  db: BasisData,
  antrian: AntrianServis[],
): Promise<{ antrian: AntrianServis[] }> {
  for (const item of antrian) {
    const id = item.id?.trim();
    if (!id || !item.nopol?.trim()) {
      throw galatValidasi("Kode antrian dan nomor polisi wajib diisi.");
    }
    const mekanik = item.mekanik?.trim()
      ? await db.query<{ id: string }>(
          "SELECT id FROM mechanics WHERE nama = $1 LIMIT 1",
          [item.mekanik],
        )
      : [];
    await db.query(
      `INSERT INTO services
         (id, nopol, motor, keluhan, mekanik_id, mekanik_nama, estimasi, status,
          dibuat_pada, dikirim_pada)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO UPDATE SET
         nopol = excluded.nopol,
         motor = excluded.motor,
         keluhan = excluded.keluhan,
         mekanik_id = excluded.mekanik_id,
         mekanik_nama = excluded.mekanik_nama,
         estimasi = excluded.estimasi,
         status = excluded.status,
         dikirim_pada = excluded.dikirim_pada`,
      [
        id,
        item.nopol,
        item.motor ?? "",
        item.keluhan ?? "",
        mekanik[0]?.id ?? null,
        item.mekanik ?? "",
        Math.max(0, Number(item.estimasi) || 0),
        item.status,
        item.dibuatPada ?? new Date().toISOString(),
        item.dikirimPada ?? null,
      ],
    );
  }
  return bacaServis(db);
}

/** Profil bengkel dan ukuran kertas nota. */
export async function bacaSistem(
  db: Db,
): Promise<{ pengaturan: PengaturanSistem }> {
  const baris = await db.query<{
    nama_bengkel: string;
    alamat: string;
    kontak: string;
    ukuran_kertas: string;
  }>(
    `SELECT nama_bengkel, alamat, kontak, ukuran_kertas FROM settings WHERE id = 1`,
  );
  const data = baris[0];
  return {
    pengaturan: {
      profil: {
        nama: data?.nama_bengkel ?? "BENGKEL MOTOR",
        alamat: data?.alamat ?? "",
        kontak: data?.kontak ?? "",
      },
      ukuranKertas: data?.ukuran_kertas === "58mm" ? "58mm" : "80mm",
    },
  };
}

/** Menyimpan profil bengkel dan ukuran kertas. */
export async function simpanSistem(
  db: BasisData,
  pengaturan: PengaturanSistem,
): Promise<{ pengaturan: PengaturanSistem }> {
  const nama = pengaturan.profil?.nama?.trim();
  if (!nama) throw galatValidasi("Nama bengkel wajib diisi.");
  const ukuran = pengaturan.ukuranKertas === "58mm" ? "58mm" : "80mm";
  await db.query(
    `INSERT INTO settings (id, nama_bengkel, alamat, kontak, ukuran_kertas, diperbarui_pada)
     VALUES (1, $1, $2, $3, $4, now())
     ON CONFLICT (id) DO UPDATE SET
       nama_bengkel = excluded.nama_bengkel,
       alamat = excluded.alamat,
       kontak = excluded.kontak,
       ukuran_kertas = excluded.ukuran_kertas,
       diperbarui_pada = now()`,
    [nama, pengaturan.profil.alamat ?? "", pengaturan.profil.kontak ?? "", ukuran],
  );
  return bacaSistem(db);
}
