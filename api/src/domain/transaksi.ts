/**
 * Pembuatan nota Kasir di server.
 *
 * Satu-satunya jalur yang boleh memotong stok. Aturan yang dijaga:
 *
 * 1. Harga dan nama barang diambil dari `parts`, bukan dari klien.
 * 2. Baris dikunci `FOR UPDATE` berurutan menurut kode part, di dalam
 *    transaksi `SERIALIZABLE`, sehingga dua kasir tidak bisa memotong stok
 *    yang sama secara bersamaan.
 * 3. `idempotency_key` unik: percobaan ulang dengan kunci yang sama
 *    mengembalikan nota yang sudah ada tanpa memotong stok dua kali.
 * 4. Nomor nota diambil dari `nota_counters` per tanggal, di dalam transaksi
 *    yang sama, sehingga tidak ada nomor kembar.
 * 5. Setiap pemotongan meninggalkan baris `stock_movements`.
 */
import type { ItemNota } from "../../../src/data/notaKasir";
import { GALAT_PG, kodeGalatDatabase, type BasisData, type Db } from "../db/jenis";
import { galatKonflik, galatValidasi } from "./galat";
import { formatNomorNota, hitungNota, tanggalDiZona, type NotaServer } from "./nota";

export interface BarisMasukan {
  part_code: string;
  qty: number;
}

export interface MasukanBayar {
  items: BarisMasukan[];
  mekanikId?: string | null;
  jasaServis: number;
  tunai: number;
  idempotencyKey: string;
  dibuatOleh?: string | null;
  /** Zona waktu bengkel; bawaan Asia/Jakarta. */
  zona?: string;
  /** Waktu transaksi; hanya diisi pengujian agar hasilnya tetap. */
  waktu?: Date;
}

export interface HasilBayar {
  nota: NotaServer;
  /** true bila permintaan ini pengulangan dari kunci idempoten yang sama. */
  ulang: boolean;
  stok: Record<string, number>;
}

interface BarisPart {
  code: string;
  name: string;
  price: string | number;
  stock: number;
}

const ZONA_BAWAAN = "Asia/Jakarta";

function barisNota(nota: {
  nomor: string;
  tanggal: string;
  waktu: string | Date;
  mekanik: string;
  jasaServis: number;
  subtotal: number;
  total: number;
  tunai: number;
  kembalian: number;
  items: ItemNota[];
}): NotaServer {
  return {
    nomor: nota.nomor,
    tanggal: nota.tanggal,
    waktu: new Date(nota.waktu).toISOString(),
    mekanik: nota.mekanik,
    jasaServis: nota.jasaServis,
    subtotal: nota.subtotal,
    total: nota.total,
    tunai: nota.tunai,
    kembalian: nota.kembalian,
    items: nota.items,
    status: "LUNAS",
  };
}

/** Membaca satu nota beserta barisnya; null bila tidak ada. */
export async function bacaNota(
  db: Db,
  nomor: string,
): Promise<NotaServer | null> {
  const kepala = await db.query<{
    nomor: string;
    tanggal: string;
    waktu: Date | string;
    mekanik_nama: string;
    jasa_servis: string | number;
    subtotal: string | number;
    total: string | number;
    tunai: string | number;
    kembalian: string | number;
  }>(
    `SELECT nomor,
            to_char(tanggal, 'YYYY-MM-DD') AS tanggal,
            waktu, mekanik_nama, jasa_servis, subtotal, total, tunai, kembalian
       FROM transactions WHERE nomor = $1`,
    [nomor],
  );
  const nota = kepala[0];
  if (!nota) return null;

  const items = await db.query<{
    part_code: string;
    nama: string;
    satuan: string;
    harga: string | number;
    qty: number;
    subtotal: string | number;
  }>(
    `SELECT part_code, nama, satuan, harga, qty, subtotal
       FROM transaction_items WHERE nomor = $1 ORDER BY id`,
    [nomor],
  );

  return barisNota({
    nomor: nota.nomor,
    tanggal: nota.tanggal,
    waktu: nota.waktu,
    mekanik: nota.mekanik_nama,
    jasaServis: Number(nota.jasa_servis),
    subtotal: Number(nota.subtotal),
    total: Number(nota.total),
    tunai: Number(nota.tunai),
    kembalian: Number(nota.kembalian),
    items: items.map((item) => ({
      kode: item.part_code,
      nama: item.nama,
      satuan: item.satuan,
      harga: Number(item.harga),
      qty: Number(item.qty),
      subtotal: Number(item.subtotal),
    })),
  });
}

/** Semua nota, urut waktu; dipakai riwayat dan rekap laporan. */
export async function daftarNota(
  db: Db,
  batas = 500,
): Promise<NotaServer[]> {
  const baris = await db.query<{ nomor: string }>(
    `SELECT nomor FROM transactions ORDER BY waktu DESC, nomor DESC LIMIT $1`,
    [batas],
  );
  const nota: NotaServer[] = [];
  for (const item of baris) {
    const lengkap = await bacaNota(db, item.nomor);
    if (lengkap) nota.push(lengkap);
  }
  return nota;
}

async function stokTerkini(
  db: Db,
  kode: string[],
): Promise<Record<string, number>> {
  if (kode.length === 0) return {};
  const penanda = kode.map((_, indeks) => `$${indeks + 1}`).join(", ");
  const baris = await db.query<{ code: string; stock: number }>(
    `SELECT code, stock FROM parts WHERE code IN (${penanda})`,
    kode,
  );
  const peta: Record<string, number> = {};
  for (const item of baris) peta[item.code] = Number(item.stock);
  return peta;
}

/** Menggabungkan baris dengan kode sama supaya qty tidak dihitung dua kali. */
function gabungBaris(items: BarisMasukan[]): BarisMasukan[] {
  const peta = new Map<string, number>();
  for (const item of items) {
    const kode = item.part_code.trim();
    const qty = Math.floor(Number(item.qty));
    if (!kode || !Number.isFinite(qty) || qty <= 0) {
      throw galatValidasi("Baris keranjang tidak sah: kode dan jumlah wajib diisi.");
    }
    peta.set(kode, (peta.get(kode) ?? 0) + qty);
  }
  return [...peta.entries()]
    .map(([part_code, qty]) => ({ part_code, qty }))
    .sort((a, b) => a.part_code.localeCompare(b.part_code));
}

async function jalankanBayar(
  db: BasisData,
  masukan: MasukanBayar,
): Promise<HasilBayar> {
  const zona = masukan.zona ?? ZONA_BAWAAN;
  const baris = gabungBaris(masukan.items);
  const jasaServis = Math.max(0, Math.floor(Number(masukan.jasaServis) || 0));
  const tunai = Math.floor(Number(masukan.tunai) || 0);

  if (baris.length === 0 && jasaServis <= 0) {
    throw galatValidasi("Tidak ada barang atau jasa yang bisa ditagih.");
  }

  return db.transaksi(
    async (tx) => {
      // 1. Pengulangan kunci idempoten: kembalikan nota yang sudah ada.
      const ada = await tx.query<{ nomor: string }>(
        "SELECT nomor FROM transactions WHERE idempotency_key = $1",
        [masukan.idempotencyKey],
      );
      if (ada[0]) {
        const nota = await bacaNota(tx, ada[0].nomor);
        if (nota) {
          return {
            nota,
            ulang: true,
            stok: await stokTerkini(
              tx,
              baris.map((item) => item.part_code),
            ),
          };
        }
      }

      // 2. Kunci baris part berurutan supaya harga dan stok tidak berubah.
      const kode = baris.map((item) => item.part_code);
      let petaPart = new Map<string, BarisPart>();
      if (kode.length > 0) {
        const penanda = kode.map((_, indeks) => `$${indeks + 1}`).join(", ");
        const rows = await tx.query<BarisPart>(
          `SELECT code, name, price, stock FROM parts
            WHERE code IN (${penanda}) ORDER BY code FOR UPDATE`,
          kode,
        );
        petaPart = new Map(rows.map((row) => [row.code, row]));
      }

      const waktu = masukan.waktu ?? new Date();
      const tanggal = tanggalDiZona(waktu, zona);

      // 3. Harga dari database, bukan dari klien; stok harus cukup.
      const items: ItemNota[] = [];
      for (const item of baris) {
        const part = petaPart.get(item.part_code);
        if (!part) {
          throw galatKonflik(
            `Barang dengan kode ${item.part_code} tidak ditemukan di master stok.`,
            { kode: item.part_code },
          );
        }
        const stok = Number(part.stock);
        if (stok < item.qty) {
          throw galatKonflik(
            `Stok ${part.name} tinggal ${stok}, tidak cukup untuk ${item.qty}.`,
            { kode: part.code, stok, diminta: item.qty },
          );
        }
        const harga = Number(part.price);
        items.push({
          kode: part.code,
          nama: part.name,
          satuan: "pcs",
          harga,
          qty: item.qty,
          subtotal: harga * item.qty,
        });
      }

      const hitungan = hitungNota(items, jasaServis, tunai);
      if (tunai < hitungan.total) {
        throw galatValidasi(
          `Uang tunai ${tunai} kurang dari total ${hitungan.total}.`,
        );
      }

      // 4. Nomor nota harian dari penghitung, di dalam transaksi yang sama.
      const penghitung = await tx.query<{ urutan: number }>(
        `INSERT INTO nota_counters (tanggal, urutan) VALUES ($1, 1)
         ON CONFLICT (tanggal) DO UPDATE SET urutan = nota_counters.urutan + 1
         RETURNING urutan`,
        [tanggal],
      );
      const urutan = Number(penghitung[0]?.urutan ?? 1);
      const nomor = formatNomorNota(tanggal, urutan);

      let mekanikNama = "";
      if (masukan.mekanikId) {
        const mekanik = await tx.query<{ nama: string }>(
          "SELECT nama FROM mechanics WHERE id = $1",
          [masukan.mekanikId],
        );
        mekanikNama = mekanik[0]?.nama ?? "";
      }

      await tx.query(
        `INSERT INTO transactions
           (nomor, tanggal, waktu, mekanik_id, mekanik_nama, jasa_servis, subtotal,
            total, tunai, kembalian, status, idempotency_key, dibuat_oleh)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'LUNAS', $11, $12)`,
        [
          nomor,
          tanggal,
          waktu,
          masukan.mekanikId ?? null,
          mekanikNama,
          jasaServis,
          hitungan.subtotal,
          hitungan.total,
          tunai,
          hitungan.kembalian,
          masukan.idempotencyKey,
          masukan.dibuatOleh ?? null,
        ],
      );

      for (const item of items) {
        await tx.query(
          `INSERT INTO transaction_items
             (nomor, part_code, nama, satuan, harga, qty, subtotal)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [nomor, item.kode, item.nama, item.satuan, item.harga, item.qty, item.subtotal],
        );
      }

      const stok: Record<string, number> = {};
      for (const item of items) {
        const sisa = await tx.query<{ stock: number }>(
          `UPDATE parts SET stock = stock - $2, diperbarui_pada = now()
            WHERE code = $1 RETURNING stock`,
          [item.kode, item.qty],
        );
        const stokSetelah = Number(sisa[0]?.stock ?? 0);
        stok[item.kode] = stokSetelah;
        await tx.query(
          `INSERT INTO stock_movements
             (part_code, tipe, qty, stok_setelah, ref_nota, dibuat_oleh)
           VALUES ($1, 'keluar', $2, $3, $4, $5)`,
          [item.kode, -item.qty, stokSetelah, nomor, masukan.dibuatOleh ?? null],
        );
      }

      return {
        ulang: false,
        stok,
        nota: barisNota({
          nomor,
          tanggal,
          waktu,
          mekanik: mekanikNama,
          jasaServis,
          subtotal: hitungan.subtotal,
          total: hitungan.total,
          tunai,
          kembalian: hitungan.kembalian,
          items,
        }),
      };
    },
    { serializable: true },
  );
}

/**
 * BAYAR: membuat nota, memotong stok, dan mencatat pergerakan stok.
 * Galat serialisasi diulang sekali; galat unik pada kunci idempoten dibaca
 * ulang sebagai pengulangan.
 */
export async function buatTransaksi(
  db: BasisData,
  masukan: MasukanBayar,
): Promise<HasilBayar> {
  try {
    return await jalankanBayar(db, masukan);
  } catch (galat) {
    const kode = kodeGalatDatabase(galat);
    if (kode === GALAT_PG.UNIK) {
      const ada = await db.query<{ nomor: string }>(
        "SELECT nomor FROM transactions WHERE idempotency_key = $1",
        [masukan.idempotencyKey],
      );
      const nota = ada[0] ? await bacaNota(db, ada[0].nomor) : null;
      if (nota) {
        return {
          nota,
          ulang: true,
          stok: await stokTerkini(
            db,
            gabungBaris(masukan.items).map((item) => item.part_code),
          ),
        };
      }
    }
    if (kode === GALAT_PG.SERIALISASI || kode === GALAT_PG.DEADLOCK) {
      return jalankanBayar(db, masukan);
    }
    throw galat;
  }
}
