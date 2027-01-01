/**
 * Impor sekali jalan dari localStorage (9C).
 *
 * Seluruh isi enam kunci dikirim admin dalam satu permintaan, divalidasi, lalu
 * ditulis dalam SATU transaksi database: bila satu entitas gagal, tidak ada
 * yang tersimpan separuh.
 *
 * Aturan penting:
 * 1. Nota diimpor lebih dulu, lalu baris Pembukuan dicocokkan dengan nomor
 *    nota. Baris yang cocok tidak ditulis (sudah menjadi turunan view) dan
 *    hanya dipakai untuk uji paritas.
 * 2. Baris kas masuk atau arsip tanpa nota asal disimpan di
 *    `pembukuan_manual` dengan id aslinya, sehingga impor ulang tidak
 *    menggandakan baris.
 * 3. Baris dengan nominal negatif, tanggal tidak sah, atau id kosong ditolak
 *    dan dilaporkan pada `peringatan`, tidak dibuang diam-diam.
 * 4. Nomor nota yang sudah ada tidak ditimpa; penghitung nota harian
 *    dinaikkan ke urutan tertinggi agar nota baru tidak bentrok.
 */
import type { RingkasanImporApi } from "../../../src/data/api/tipeRespons";
import type { ArsipTransaksi } from "../../../src/data/arsip";
import type { KasMasuk } from "../../../src/data/kasirPembukuan";
import type { AbsensiShift, MekanikBengkel } from "../../../src/data/mekanik";
import type { NotaKasir } from "../../../src/data/notaKasir";
import type { AntrianServis } from "../../../src/data/servis";
import type { PengaturanSistem } from "../../../src/data/sistem";
import type { Part } from "../../../src/data/tabelbase";
import type { BasisData, Db } from "../db/jenis";
import { parseHarga } from "./angka";

export interface PayloadImpor {
  sistem?: { versi: number; disimpanPada: string; pengaturan: PengaturanSistem } | null;
  stok?: { versi: number; disimpanPada: string; parts: Part[] } | null;
  transaksi?: { versi: number; disimpanPada: string; nota: NotaKasir[] } | null;
  pembukuan?: {
    versi: number;
    disimpanPada: string;
    kasMasuk: KasMasuk[];
    arsip: ArsipTransaksi[];
  } | null;
  mekanik?: {
    versi: number;
    disimpanPada: string;
    mekanik: MekanikBengkel[];
    absensi: AbsensiShift[];
  } | null;
  servis?: { versi: number; disimpanPada: string; antrian: AntrianServis[] } | null;
}

export interface HasilKlasifikasi {
  kasMasukCocok: KasMasuk[];
  kasMasukManual: KasMasuk[];
  arsipCocok: ArsipTransaksi[];
  arsipManual: ArsipTransaksi[];
  ditolak: string[];
}

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const POLA_NOTA = /^TRX-\d{8}-\d{4}$/;

/** Tanggal sah dan benar-benar ada (bukan 2027-02-31). */
export function tanggalSah(nilai: unknown): boolean {
  const teks = String(nilai ?? "").slice(0, 10);
  if (!POLA_TANGGAL.test(teks)) return false;
  const waktu = new Date(`${teks}T00:00:00Z`);
  return (
    !Number.isNaN(waktu.getTime()) && waktu.toISOString().slice(0, 10) === teks
  );
}

/**
 * Memisahkan baris Pembukuan menjadi turunan nota dan catatan manual, sekaligus
 * menolak bentuk yang tidak layak. Fungsi murni, diuji terpisah dari database.
 */
export function klasifikasiPembukuan(
  kasMasuk: KasMasuk[],
  arsip: ArsipTransaksi[],
  nomorNota: Set<string>,
): HasilKlasifikasi {
  const hasil: HasilKlasifikasi = {
    kasMasukCocok: [],
    kasMasukManual: [],
    arsipCocok: [],
    arsipManual: [],
    ditolak: [],
  };

  for (const baris of kasMasuk) {
    const id = String(baris?.id ?? "").trim();
    const nominal = Number(baris?.nominal);
    if (!id) {
      hasil.ditolak.push("kas masuk tanpa id");
      continue;
    }
    if (!Number.isFinite(nominal) || nominal < 0) {
      hasil.ditolak.push(`kas masuk ${id}: nominal tidak sah`);
      continue;
    }
    if (!tanggalSah(baris.tanggal)) {
      hasil.ditolak.push(`kas masuk ${id}: tanggal tidak sah`);
      continue;
    }
    const nomor = String(baris.nomorNota ?? "").trim();
    if (nomor && nomorNota.has(nomor)) {
      hasil.kasMasukCocok.push(baris);
    } else {
      hasil.kasMasukManual.push(baris);
    }
  }

  for (const baris of arsip) {
    const id = String(baris?.id ?? "").trim();
    const total = Number(baris?.total);
    if (!id) {
      hasil.ditolak.push("arsip tanpa id");
      continue;
    }
    if (!Number.isFinite(total) || total < 0) {
      hasil.ditolak.push(`arsip ${id}: nominal tidak sah`);
      continue;
    }
    if (!tanggalSah(baris.date)) {
      hasil.ditolak.push(`arsip ${id}: tanggal tidak sah`);
      continue;
    }
    if (POLA_NOTA.test(id)) {
      // Arsip turunan nota selalu memakai nomor nota sebagai id.
      hasil.arsipCocok.push(baris);
    } else {
      hasil.arsipManual.push(baris);
    }
  }

  return hasil;
}

function urutanDariNomor(nomor: string): number {
  const cocok = nomor.match(/-(\d{4})$/);
  return cocok ? Number.parseInt(cocok[1], 10) : 0;
}

async function simpanParts(
  tx: Db,
  parts: Part[],
  peringatan: string[],
  dibuatOleh: string | null,
): Promise<{ parts: number; movements: number }> {
  let jumlahParts = 0;
  let jumlahGerak = 0;
  for (const part of parts) {
    const kode = String(part?.code ?? "").trim();
    const nama = String(part?.name ?? "").trim();
    const stok = Math.floor(Number(part?.stock));
    const harga = parseHarga(part?.price);
    if (!kode || !nama) {
      peringatan.push(`part ${kode || "(tanpa kode)"}: kode/nama kosong`);
      continue;
    }
    if (!Number.isFinite(stok) || stok < 0) {
      peringatan.push(`part ${kode}: stok tidak sah`);
      continue;
    }
    if (!Number.isFinite(harga) || harga < 0) {
      peringatan.push(`part ${kode}: harga tidak sah`);
      continue;
    }
    const lama = await tx.query<{ stock: string | number }>(
      "SELECT stock FROM parts WHERE code = $1",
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
    jumlahParts += 1;
    // Pergerakan stok hanya dicatat bila barang baru atau stoknya berubah,
    // supaya impor ulang tidak menumpuk riwayat.
    const stokLama = lama[0] ? Number(lama[0].stock) : 0;
    if (stok !== stokLama) {
      await tx.query(
        `INSERT INTO stock_movements
           (part_code, tipe, qty, stok_setelah, ref_nota, dibuat_oleh)
         VALUES ($1, $2, $3, $4, NULL, $5)`,
        [kode, lama[0] ? "koreksi" : "masuk", stok - stokLama, stok, dibuatOleh],
      );
      jumlahGerak += 1;
    }
  }
  return { parts: jumlahParts, movements: jumlahGerak };
}

async function simpanNota(
  tx: Db,
  nota: NotaKasir[],
  peringatan: string[],
  dibuatOleh: string | null,
): Promise<{ transaksi: number; item: number; nomor: Set<string> }> {
  const nomor = new Set<string>();
  let jumlahTransaksi = 0;
  let jumlahItem = 0;
  const penghitung = new Map<string, number>();

  for (const satu of nota) {
    const kodeNota = String(satu?.nomor ?? "").trim();
    if (!POLA_NOTA.test(kodeNota)) {
      peringatan.push(`nota ${kodeNota || "(tanpa nomor)"}: nomor tidak sah`);
      continue;
    }
    const tanggal = String(satu?.tanggal ?? "").slice(0, 10);
    if (!tanggalSah(tanggal)) {
      peringatan.push(`nota ${kodeNota}: tanggal tidak sah`);
      continue;
    }
    const subtotal = Math.floor(Number(satu?.subtotal) || 0);
    const jasa = Math.floor(Number(satu?.jasaServis) || 0);
    const total = Math.floor(Number(satu?.total) || 0);
    if (subtotal < 0 || jasa < 0 || total !== subtotal + jasa) {
      peringatan.push(`nota ${kodeNota}: total tidak sama dengan subtotal + jasa`);
      continue;
    }
    nomor.add(kodeNota);

    const masuk = await tx.query<{ nomor: string }>(
      `INSERT INTO transactions
         (nomor, tanggal, waktu, mekanik_nama, jasa_servis, subtotal, total, tunai,
          kembalian, status, idempotency_key, dibuat_oleh)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'LUNAS', $10, $11)
       ON CONFLICT (nomor) DO NOTHING
       RETURNING nomor`,
      [
        kodeNota,
        tanggal,
        satu?.waktu ?? new Date().toISOString(),
        satu?.mekanik ?? "",
        jasa,
        subtotal,
        total,
        Math.floor(Number(satu?.tunai) || total),
        Math.floor(Number(satu?.kembalian) || 0),
        `impor:${kodeNota}`,
        dibuatOleh,
      ],
    );
    if (masuk.length === 0) continue;
    jumlahTransaksi += 1;

    for (const item of satu?.items ?? []) {
      const qty = Math.floor(Number(item?.qty));
      if (!item?.kode || !Number.isFinite(qty) || qty <= 0) {
        peringatan.push(`nota ${kodeNota}: baris barang tidak sah`);
        continue;
      }
      const harga = Math.floor(Number(item.harga) || 0);
      await tx.query(
        `INSERT INTO transaction_items
           (nomor, part_code, nama, satuan, harga, qty, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          kodeNota,
          item.kode,
          item.nama ?? item.kode,
          item.satuan ?? "pcs",
          harga,
          qty,
          Math.floor(Number(item.subtotal) || harga * qty),
        ],
      );
      jumlahItem += 1;
    }

    const urutan = urutanDariNomor(kodeNota);
    const sebelumnya = penghitung.get(tanggal) ?? 0;
    if (urutan > sebelumnya) penghitung.set(tanggal, urutan);
  }

  for (const [tanggal, urutan] of penghitung) {
    await tx.query(
      `INSERT INTO nota_counters (tanggal, urutan) VALUES ($1, $2)
       ON CONFLICT (tanggal) DO UPDATE
         SET urutan = GREATEST(nota_counters.urutan, excluded.urutan)`,
      [tanggal, urutan],
    );
  }

  return { transaksi: jumlahTransaksi, item: jumlahItem, nomor };
}

/** Menjalankan impor lengkap dalam satu transaksi database. */
export async function imporSekali(
  db: BasisData,
  payload: PayloadImpor,
  dibuatOleh: string | null,
): Promise<RingkasanImporApi> {
  const peringatan: string[] = [];
  const ringkasan: RingkasanImporApi = {
    versiSumber: payload.sistem?.versi ?? payload.stok?.versi ?? 1,
    disimpanPada:
      payload.sistem?.disimpanPada ??
      payload.stok?.disimpanPada ??
      new Date().toISOString(),
    jumlah: {
      parts: 0,
      stockMovements: 0,
      transactions: 0,
      transactionItems: 0,
      mechanics: 0,
      attendance: 0,
      services: 0,
      kasMasukCocok: 0,
      kasMasukManual: 0,
      arsipCocok: 0,
      arsipManual: 0,
    },
    peringatan,
  };

  return db.transaksi(async (tx) => {
    if (payload.sistem) {
      const nama = payload.sistem.pengaturan?.profil?.nama?.trim();
      if (!nama) {
        peringatan.push("pengaturan: nama bengkel kosong, dilewati");
      } else {
        await tx.query(
          `INSERT INTO settings (id, nama_bengkel, alamat, kontak, ukuran_kertas, diperbarui_pada)
           VALUES (1, $1, $2, $3, $4, now())
           ON CONFLICT (id) DO UPDATE SET
             nama_bengkel = excluded.nama_bengkel,
             alamat = excluded.alamat,
             kontak = excluded.kontak,
             ukuran_kertas = excluded.ukuran_kertas,
             diperbarui_pada = now()`,
          [
            nama,
            payload.sistem.pengaturan.profil.alamat ?? "",
            payload.sistem.pengaturan.profil.kontak ?? "",
            payload.sistem.pengaturan.ukuranKertas === "58mm" ? "58mm" : "80mm",
          ],
        );
      }
    }

    if (payload.stok) {
      const hasil = await simpanParts(
        tx,
        payload.stok.parts ?? [],
        peringatan,
        dibuatOleh,
      );
      ringkasan.jumlah.parts = hasil.parts;
      ringkasan.jumlah.stockMovements = hasil.movements;
    }

    if (payload.mekanik) {
      for (const mekanik of payload.mekanik.mekanik ?? []) {
        if (!mekanik?.id || !mekanik?.nama) {
          peringatan.push("mekanik tanpa kode/nama dilewati");
          continue;
        }
        await tx.query(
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
            mekanik.id,
            mekanik.nama,
            mekanik.spesialisasi ?? "",
            mekanik.telepon ?? "",
            mekanik.status === "Cuti" ? "Cuti" : "Aktif",
            mekanik.tarif?.jenis === "nominal" ? "nominal" : "persen",
            Math.max(0, Number(mekanik.tarif?.nilai) || 0),
          ],
        );
        ringkasan.jumlah.mechanics += 1;
      }
      for (const absen of payload.mekanik.absensi ?? []) {
        if (!absen?.mekanikId || !tanggalSah(absen.tanggal)) {
          peringatan.push("absensi tanpa mekanik/tanggal sah dilewati");
          continue;
        }
        const tanggal = String(absen.tanggal).slice(0, 10);
        await tx.query(
          `INSERT INTO attendance (id, tanggal, mekanik_id, shift, status)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (tanggal, mekanik_id) DO NOTHING`,
          [
            absen.id || `${tanggal}#${absen.mekanikId}`,
            tanggal,
            absen.mekanikId,
            absen.shift,
            absen.status,
          ],
        );
        ringkasan.jumlah.attendance += 1;
      }
    }

    if (payload.transaksi) {
      const hasil = await simpanNota(
        tx,
        payload.transaksi.nota ?? [],
        peringatan,
        dibuatOleh,
      );
      ringkasan.jumlah.transactions = hasil.transaksi;
      ringkasan.jumlah.transactionItems = hasil.item;

      if (payload.servis) {
        for (const antrian of payload.servis.antrian ?? []) {
          if (!antrian?.id || !antrian?.nopol) {
            peringatan.push("antrian servis tanpa kode/nopol dilewati");
            continue;
          }
          await tx.query(
            `INSERT INTO services
               (id, nopol, motor, keluhan, mekanik_nama, estimasi, status,
                dibuat_pada, dikirim_pada)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             ON CONFLICT (id) DO UPDATE SET
               nopol = excluded.nopol,
               motor = excluded.motor,
               keluhan = excluded.keluhan,
               mekanik_nama = excluded.mekanik_nama,
               estimasi = excluded.estimasi,
               status = excluded.status,
               dikirim_pada = excluded.dikirim_pada`,
            [
              antrian.id,
              antrian.nopol,
              antrian.motor ?? "",
              antrian.keluhan ?? "",
              antrian.mekanik ?? "",
              Math.max(0, Number(antrian.estimasi) || 0),
              antrian.status,
              antrian.dibuatPada ?? new Date().toISOString(),
              antrian.dikirimPada ?? null,
            ],
          );
          ringkasan.jumlah.services += 1;
        }
      }

      if (payload.pembukuan) {
        const klasifikasi = klasifikasiPembukuan(
          payload.pembukuan.kasMasuk ?? [],
          payload.pembukuan.arsip ?? [],
          hasil.nomor,
        );
        peringatan.push(...klasifikasi.ditolak);
        ringkasan.jumlah.kasMasukCocok = klasifikasi.kasMasukCocok.length;
        ringkasan.jumlah.arsipCocok = klasifikasi.arsipCocok.length;

        for (const baris of klasifikasi.kasMasukManual) {
          await tx.query(
            `INSERT INTO pembukuan_manual
               (id, jenis, nomor_nota, kategori, tanggal, jam, keterangan, mekanik,
                nominal, sumber)
             VALUES ($1, 'kas_masuk', $2, $3, $4, $5, $6, $7, $8, 'impor-lokal')
             ON CONFLICT (id) DO NOTHING`,
            [
              baris.id,
              baris.nomorNota ?? "",
              baris.kategori,
              String(baris.tanggal).slice(0, 10),
              baris.jam ?? "",
              baris.keterangan ?? "",
              baris.mekanik ?? "",
              Math.floor(Number(baris.nominal) || 0),
            ],
          );
          ringkasan.jumlah.kasMasukManual += 1;
        }

        for (const baris of klasifikasi.arsipManual) {
          await tx.query(
            `INSERT INTO pembukuan_manual
               (id, jenis, nomor_nota, kategori, tanggal, jam, keterangan, mekanik,
                nominal, sumber)
             VALUES ($1, 'arsip', $2, $3, $4, $5, $6, $7, $8, 'impor-lokal')
             ON CONFLICT (id) DO NOTHING`,
            [
              baris.id,
              "",
              baris.category ?? "",
              String(baris.date).slice(0, 10),
              baris.time ?? "",
              baris.item ?? "",
              baris.mechanic ?? "",
              Math.floor(Number(baris.total) || 0),
            ],
          );
          ringkasan.jumlah.arsipManual += 1;
        }
      }
    }

    await tx.query(
      `INSERT INTO audit_log (user_id, aksi, entitas, entitas_id, detail)
       VALUES ($1, 'impor-migrasi', 'migrasi', '9c', $2)`,
      [dibuatOleh, JSON.stringify(ringkasan.jumlah)],
    );

    return ringkasan;
  });
}
