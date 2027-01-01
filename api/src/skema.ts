/**
 * Skema validasi permintaan (zod).
 *
 * Validasi dilakukan di server, bukan hanya di klien: harga dan nama barang
 * tetap diambil dari database, dan bentuk masukan ditolak sebelum menyentuh
 * data.
 */
import { z } from "zod";

export const SkemaMasuk = z.object({
  username: z.string().trim().min(1, "Nama pengguna wajib diisi."),
  sandi: z.string().min(1, "Sandi wajib diisi."),
});

export const SkemaBarisBayar = z.object({
  part_code: z.string().trim().min(1),
  qty: z.number().int().positive(),
});

export const SkemaBayar = z.object({
  items: z.array(SkemaBarisBayar).max(200).default([]),
  mekanikId: z.string().trim().min(1).nullish(),
  jasaServis: z.number().int().min(0).default(0),
  tunai: z.number().int().min(0),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const SkemaPart = z.object({
  code: z.string().trim().min(1),
  name: z.string().trim().min(1),
  merk: z.string().default(""),
  motor: z.string().default(""),
  category: z.string().default(""),
  stock: z.number().int().min(0),
  price: z.union([z.string(), z.number()]),
  rak: z.string().default(""),
  extraCells: z.record(z.string(), z.string()).optional(),
});

export const SkemaStok = z.object({
  parts: z.array(SkemaPart).max(5000),
  orders: z.array(z.unknown()).optional(),
  skemaAreaKerja: z.array(z.unknown()).optional(),
  partsTerbit: z.array(z.unknown()).optional(),
  skemaTerbit: z.array(z.unknown()).optional(),
  beranda: z.unknown().optional(),
});

export const SkemaMekanik = z.object({
  mekanik: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        nama: z.string().trim().min(1),
        spesialisasi: z.string().default(""),
        telepon: z.string().default(""),
        status: z.enum(["Aktif", "Cuti"]),
        tarif: z.object({
          jenis: z.enum(["persen", "nominal"]),
          nilai: z.number().min(0),
        }),
      }),
    )
    .max(500),
  absensi: z
    .array(
      z.object({
        id: z.string().default(""),
        tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        mekanikId: z.string().trim().min(1),
        shift: z.enum(["Pagi", "Siang", "Malam"]),
        status: z.enum(["Hadir", "Izin"]),
      }),
    )
    .max(20000)
    .default([]),
});

export const SkemaServis = z.object({
  antrian: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        nopol: z.string().trim().min(1),
        motor: z.string().default(""),
        keluhan: z.string().default(""),
        mekanik: z.string().default(""),
        estimasi: z.number().min(0),
        status: z.enum(["Menunggu", "Dikerjakan", "Selesai"]),
        dibuatPada: z.string().min(1),
        dikirimPada: z.string().optional(),
      }),
    )
    .max(5000),
});

export const SkemaSistem = z.object({
  pengaturan: z.object({
    profil: z.object({
      nama: z.string().trim().min(1),
      alamat: z.string().default(""),
      kontak: z.string().default(""),
    }),
    ukuranKertas: z.enum(["58mm", "80mm"]),
  }),
});

/** Potret enam kunci localStorage; bentuk rinci divalidasi di domain impor. */
export const SkemaImpor = z.object({
  sistem: z
    .object({
      versi: z.number().int(),
      disimpanPada: z.string(),
      pengaturan: z.unknown(),
    })
    .nullish(),
  stok: z
    .object({
      versi: z.number().int(),
      disimpanPada: z.string(),
      parts: z.array(z.unknown()).default([]),
    })
    .nullish(),
  transaksi: z
    .object({
      versi: z.number().int(),
      disimpanPada: z.string(),
      nota: z.array(z.unknown()).default([]),
    })
    .nullish(),
  pembukuan: z
    .object({
      versi: z.number().int(),
      disimpanPada: z.string(),
      kasMasuk: z.array(z.unknown()).default([]),
      arsip: z.array(z.unknown()).default([]),
    })
    .nullish(),
  mekanik: z
    .object({
      versi: z.number().int(),
      disimpanPada: z.string(),
      mekanik: z.array(z.unknown()).default([]),
      absensi: z.array(z.unknown()).default([]),
    })
    .nullish(),
  servis: z
    .object({
      versi: z.number().int(),
      disimpanPada: z.string(),
      antrian: z.array(z.unknown()).default([]),
    })
    .nullish(),
});
