/**
 * Pembukuan mode server: kas masuk dan arsip penjualan dibaca dari view
 * `v_kas_masuk` dan `v_arsip_penjualan`, bukan ditulis ulang dari Kasir.
 *
 * Karena turunan nota, mencetak ulang nota atau mengulang BAYAR tidak pernah
 * menambah baris kedua. Baris lama tanpa nota asal tetap tampil lewat tabel
 * `pembukuan_manual`.
 */
import type { ArsipTransaksi } from "../../../src/data/arsip";
import type { KasMasuk } from "../../../src/data/kasirPembukuan";
import type { Db } from "../db/jenis";

interface BarisKasMasuk {
  id: string;
  asal: string;
  nomor_nota: string;
  kategori: string;
  tanggal: string | Date | null;
  waktu: Date | string | null;
  nominal: string | number;
  mekanik: string;
  keterangan: string;
}

interface BarisArsip {
  id: string;
  asal: string;
  nomor_nota: string;
  tanggal: string | Date | null;
  waktu: Date | string | null;
  mekanik: string;
  total: string | number;
  kategori: string;
  keterangan: string;
}

export interface IsiPembukuan {
  kasMasuk: KasMasuk[];
  arsip: ArsipTransaksi[];
}

function tanggalTeks(nilai: string | Date | null): string {
  if (!nilai) return "";
  if (typeof nilai === "string") return nilai.slice(0, 10);
  return nilai.toISOString().slice(0, 10);
}

function jamTeks(nilai: Date | string | null, zona: string): string {
  if (!nilai) return "";
  const waktu = new Date(nilai);
  if (Number.isNaN(waktu.getTime())) return "";
  // `en-GB` dipakai supaya pemisah jam-menit selalu titik dua (HH:MM),
  // bukan titik seperti keluaran locale id-ID.
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zona,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(waktu);
}

function waktuIso(nilai: Date | string | null): string {
  if (!nilai) return "";
  const waktu = new Date(nilai);
  return Number.isNaN(waktu.getTime()) ? "" : waktu.toISOString();
}

/** Membaca seluruh kas masuk dan arsip penjualan untuk ditampilkan klien. */
export async function bacaPembukuan(
  db: Db,
  zona = "Asia/Jakarta",
): Promise<IsiPembukuan> {
  const kas = await db.query<BarisKasMasuk>(
    `SELECT id, asal, nomor_nota, kategori, tanggal, waktu, nominal, mekanik, keterangan
       FROM v_kas_masuk ORDER BY tanggal, waktu, id`,
  );
  const arsip = await db.query<BarisArsip>(
    `SELECT id, asal, nomor_nota, tanggal, waktu, mekanik, total, kategori, keterangan
       FROM v_arsip_penjualan ORDER BY tanggal, waktu, id`,
  );

  // Jumlah qty per nota dipakai sebagai isi kolom qty arsip turunan nota.
  const qty = await db.query<{ nomor: string; qty: string | number }>(
    `SELECT nomor, SUM(qty) AS qty FROM transaction_items GROUP BY nomor`,
  );
  const petaQty = new Map(qty.map((item) => [item.nomor, Number(item.qty)]));

  return {
    kasMasuk: kas.map((baris) => ({
      id: baris.id,
      nomorNota: baris.nomor_nota,
      kategori: baris.kategori === "Jasa Servis" ? "Jasa Servis" : "Sparepart",
      tanggal: tanggalTeks(baris.tanggal),
      jam: jamTeks(baris.waktu, zona),
      waktu: waktuIso(baris.waktu),
      keterangan:
        baris.keterangan ||
        (baris.asal === "nota"
          ? `Kas masuk nota ${baris.nomor_nota}`
          : "Catatan lama tanpa nota"),
      mekanik: baris.mekanik,
      nominal: Number(baris.nominal),
    })),
    arsip: arsip.map((baris) => ({
      id: baris.id,
      date: tanggalTeks(baris.tanggal),
      time: jamTeks(baris.waktu, zona),
      motor: "-",
      category:
        baris.kategori === "Servis" ||
        baris.kategori === "Oli" ||
        baris.kategori === "Ban"
          ? (baris.kategori as ArsipTransaksi["category"])
          : "Sparepart",
      item: baris.keterangan || `Nota ${baris.nomor_nota}`,
      qty: petaQty.get(baris.nomor_nota) ?? 1,
      mechanic: baris.mekanik,
      total: Number(baris.total),
    })),
  };
}
