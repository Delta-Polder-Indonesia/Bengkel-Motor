/**
 * Pemetaan nota Kasir menjadi catatan Pembukuan (kas masuk) dan Arsip
 * penjualan.
 *
 * Semua fungsi di sini murni: menerima `NotaKasir` yang sudah tersimpan,
 * mengembalikan baris baru, dan tidak menyentuh stok maupun localStorage.
 * Kunci idempoten memakai nomor nota:
 *
 * - kas masuk: `<nomor>#part` dan `<nomor>#jasa`
 * - arsip penjualan: `<nomor>` nota itu sendiri
 *
 * Karena itu BAYAR berulang, cetak ulang, atau pembacaan ulang halaman tidak
 * pernah menambah baris kedua. Bengkel ini bebas pajak dan tanpa diskon,
 * jadi nominal kas masuk selalu subtotal barang dan jasa servis apa adanya.
 */
import type { ArsipTransaksi, KategoriArsip } from "./arsip";
import { jamLokal, type NotaKasir } from "./notaKasir";

/** Pemisahan kas masuk: penjualan barang dan jasa servis. */
export type KategoriKasMasuk = "Sparepart" | "Jasa Servis";

/** Satu baris kas masuk pada Pembukuan. */
export interface KasMasuk {
  /** Kunci idempoten: nomor nota ditambah jenis kasnya. */
  id: string;
  /** Nomor nota asal; dipakai untuk menelusuri kembali ke Kasir. */
  nomorNota: string;
  kategori: KategoriKasMasuk;
  /** Tanggal lokal YYYY-MM-DD, sama dengan tanggal nota. */
  tanggal: string;
  /** Jam bentuk HH:MM untuk kolom tabel. */
  jam: string;
  /** Waktu ISO agar urutan baris stabil. */
  waktu: string;
  keterangan: string;
  mekanik: string;
  nominal: number;
}

/** Id baris kas masuk untuk satu nota dan satu kategori. */
export function idKasMasuk(
  nomorNota: string,
  kategori: KategoriKasMasuk,
): string {
  return `${nomorNota}#${kategori === "Sparepart" ? "part" : "jasa"}`;
}

/**
 * Baris kas masuk dari satu nota: satu baris barang bila ada subtotal, dan
 * satu baris jasa servis bila ada biaya jasa.
 */
export function kasMasukDariNota(nota: NotaKasir): KasMasuk[] {
  const baris: KasMasuk[] = [];
  const dasar = {
    nomorNota: nota.nomor,
    tanggal: nota.tanggal,
    jam: jamLokal(nota.waktu),
    waktu: nota.waktu,
    mekanik: nota.mekanik,
  };

  if (nota.subtotal > 0) {
    const jumlahQty = nota.items.reduce((total, item) => total + item.qty, 0);
    baris.push({
      ...dasar,
      id: idKasMasuk(nota.nomor, "Sparepart"),
      kategori: "Sparepart",
      keterangan:
        nota.items.length === 0
          ? "Penjualan barang"
          : `${nota.items.length} jenis barang, ${jumlahQty} pcs`,
      nominal: nota.subtotal,
    });
  }

  if (nota.jasaServis > 0) {
    baris.push({
      ...dasar,
      id: idKasMasuk(nota.nomor, "Jasa Servis"),
      kategori: "Jasa Servis",
      keterangan: `Jasa servis - ${nota.mekanik}`,
      nominal: nota.jasaServis,
    });
  }

  return baris;
}

const KATA_KUNCI_BAN = ["ban", "velg"];
const KATA_KUNCI_OLI = ["oli", "pelumas"];

/**
 * Kategori arsip diturunkan dari isi nota: tanpa barang berarti jasa servis,
 * nama barang yang menyebut ban atau oli mengikuti kelompoknya, selebihnya
 * sparepart. Tidak ada kategori baru yang dikarang di luar pilihan arsip.
 */
function kategoriArsipDariNota(nota: NotaKasir): KategoriArsip {
  if (nota.items.length === 0) return "Servis";
  const teks = nota.items
    .map((item) => item.nama.toLocaleLowerCase("id-ID"))
    .join(" ");
  if (KATA_KUNCI_BAN.some((kata) => teks.includes(kata))) return "Ban";
  if (KATA_KUNCI_OLI.some((kata) => teks.includes(kata))) return "Oli";
  return "Sparepart";
}

/** Satu baris arsip penjualan dari satu nota Kasir. */
export function arsipDariNota(nota: NotaKasir): ArsipTransaksi {
  const daftarBarang = nota.items
    .map((item) => `${item.nama} x${item.qty}`)
    .join(", ");
  const jasa = nota.jasaServis > 0 ? `Jasa servis (${nota.mekanik})` : "";
  const ringkasan =
    [daftarBarang, jasa].filter((bagian) => bagian.length > 0).join(" + ") ||
    "Tanpa barang";

  return {
    id: nota.nomor,
    date: nota.tanggal,
    time: jamLokal(nota.waktu),
    // Kasir belum mencatat nomor polisi, jadi kolom unit diisi tanda kosong.
    motor: "-",
    category: kategoriArsipDariNota(nota),
    item: ringkasan,
    qty: nota.items.reduce((total, item) => total + item.qty, 0),
    mechanic: nota.mekanik,
    total: nota.total,
  };
}

/** Gabungkan kas masuk baru tanpa menduplikasi id yang sudah ada. */
export function gabungKasMasuk(
  lama: KasMasuk[],
  baru: KasMasuk[],
): KasMasuk[] {
  const sudahAda = new Set(lama.map((baris) => baris.id));
  const tambahan = baru.filter((baris) => !sudahAda.has(baris.id));
  return tambahan.length === 0 ? lama : [...lama, ...tambahan];
}

/** Gabungkan arsip baru tanpa menduplikasi nomor nota yang sudah ada. */
export function gabungArsip(
  lama: ArsipTransaksi[],
  baru: ArsipTransaksi[],
): ArsipTransaksi[] {
  const sudahAda = new Set(lama.map((baris) => baris.id));
  const tambahan = baru.filter((baris) => !sudahAda.has(baris.id));
  return tambahan.length === 0 ? lama : [...lama, ...tambahan];
}

export interface RingkasanKasMasuk {
  jumlahBaris: number;
  jumlahNota: number;
  sparepart: number;
  jasaServis: number;
  total: number;
}

/** Ringkasan kas masuk, bisa dibatasi satu tanggal (mis. hari ini). */
export function ringkasanKasMasuk(
  daftar: KasMasuk[],
  tanggal?: string,
): RingkasanKasMasuk {
  const dipakai = tanggal
    ? daftar.filter((baris) => baris.tanggal === tanggal)
    : daftar;
  const nominal = dipakai.reduce(
    (jumlah, baris) => ({
      sparepart:
        jumlah.sparepart + (baris.kategori === "Sparepart" ? baris.nominal : 0),
      jasaServis:
        jumlah.jasaServis +
        (baris.kategori === "Jasa Servis" ? baris.nominal : 0),
      total: jumlah.total + baris.nominal,
    }),
    { sparepart: 0, jasaServis: 0, total: 0 },
  );
  return {
    jumlahBaris: dipakai.length,
    jumlahNota: new Set(dipakai.map((baris) => baris.nomorNota)).size,
    ...nominal,
  };
}
