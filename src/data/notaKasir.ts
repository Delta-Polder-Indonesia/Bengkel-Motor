/**
 * Catatan nota transaksi Kasir.
 *
 * Modul ini murni (tanpa efek samping dan tanpa localStorage) supaya aturan
 * penomoran, bentuk catatan, dan filter harian mudah diuji terpisah dari
 * tampilan. Penyimpanannya ada di `notaStorage.ts` dengan kunci tersendiri,
 * `bengkel.transaksi.v1`, agar tidak menimpa simpanan stok.
 *
 * Nomor nota berurutan per hari dengan bentuk `TRX-YYYYMMDD-0001`. Nomor
 * dihitung dari urutan terakhir yang sudah tersimpan pada tanggal itu,
 * sehingga transaksi beruntun selalu naik dan catatan tidak pernah
 * memakai nomor yang sama dua kali. Bengkel ini bebas pajak dan tanpa
 * diskon, jadi total nota hanya subtotal barang ditambah jasa servis.
 */
import type { ItemKasir } from "./kasir";

/** Awalan nomor nota yang tampil di struk dan riwayat. */
export const PREFIKS_NOTA = "TRX";

/** Satu-satunya status yang disimpan: transaksi sudah dibayar penuh. */
export const STATUS_NOTA_LUNAS = "LUNAS";

/** Baris barang yang dibekukan di dalam nota. */
export interface ItemNota {
  kode: string;
  nama: string;
  satuan: string;
  harga: number;
  qty: number;
  /** Harga jual dikali jumlah, dibulatkan ke rupiah penuh. */
  subtotal: number;
}

/** Satu transaksi kasir yang sudah lunas. */
export interface NotaKasir {
  /** Nomor unik berurutan per hari, mis. TRX-20270101-0001. */
  nomor: string;
  /** Tanggal lokal bentuk YYYY-MM-DD; dipakai filter riwayat harian. */
  tanggal: string;
  /** Waktu transaksi dalam ISO, dipakai urutan jam pada riwayat. */
  waktu: string;
  items: ItemNota[];
  mekanik: string;
  jasaServis: number;
  subtotal: number;
  total: number;
  tunai: number;
  kembalian: number;
  status: typeof STATUS_NOTA_LUNAS;
}

/** Data yang dikirim kasir ke App saat BAYAR berhasil. */
export interface DataBayarKasir {
  keranjang: ItemKasir[];
  mekanik: string;
  jasaServis: number;
  tunai: number;
}

/** Tanggal lokal bentuk YYYY-MM-DD dari sebuah waktu. */
export function tanggalLokal(waktu: Date = new Date()): string {
  const tahun = waktu.getFullYear();
  const bulan = String(waktu.getMonth() + 1).padStart(2, "0");
  const tanggal = String(waktu.getDate()).padStart(2, "0");
  return `${tahun}-${bulan}-${tanggal}`;
}

/** Jam lokal bentuk HH:MM untuk kolom waktu pada riwayat. */
export function jamLokal(waktu: string): string {
  const tanggal = new Date(waktu);
  if (Number.isNaN(tanggal.getTime())) return "";
  const jam = String(tanggal.getHours()).padStart(2, "0");
  const menit = String(tanggal.getMinutes()).padStart(2, "0");
  return `${jam}:${menit}`;
}

/** Nomor nota dari tanggal dan urutan, mis. TRX-20270101-0007. */
export function formatNomorNota(tanggal: string, urutan: number): string {
  const angka = tanggal.replace(/\D/g, "");
  const bulat = Number.isFinite(urutan) && urutan > 0 ? Math.floor(urutan) : 1;
  return `${PREFIKS_NOTA}-${angka}-${String(bulat).padStart(4, "0")}`;
}

/** Urutan pada nomor nota; 0 bila bentuknya tidak dikenali. */
export function urutanNomorNota(nomor: string): number {
  const cocok = nomor.match(/-(\d+)$/);
  if (!cocok) return 0;
  const angka = Number.parseInt(cocok[1], 10);
  return Number.isFinite(angka) ? angka : 0;
}

/** Urutan berikutnya untuk satu tanggal: urutan tertinggi ditambah satu. */
export function urutanBerikutnya(daftar: NotaKasir[], tanggal: string): number {
  return daftar.reduce((tertinggi, nota) => {
    if (nota.tanggal !== tanggal) return tertinggi;
    return Math.max(tertinggi, urutanNomorNota(nota.nomor));
  }, 0) + 1;
}

/** Nomor nota berikutnya untuk satu tanggal. */
export function nomorBerikutnya(daftar: NotaKasir[], tanggal: string): string {
  return formatNomorNota(tanggal, urutanBerikutnya(daftar, tanggal));
}

/**
 * Susun catatan nota dari isi keranjang. Nomor diambil dari daftar yang
 * sudah tersimpan supaya berurutan per hari; `waktu` bisa diisi pada uji.
 */
export function buatNota(
  data: DataBayarKasir & { daftar: NotaKasir[]; waktu?: Date },
): NotaKasir {
  const waktu = data.waktu ?? new Date();
  const tanggal = tanggalLokal(waktu);
  const items: ItemNota[] = data.keranjang.map((item) => ({
    kode: item.kode,
    nama: item.nama,
    satuan: item.satuan,
    harga: item.harga,
    qty: item.qty,
    subtotal: Math.round(item.harga * item.qty),
  }));
  const subtotal = items.reduce((total, item) => total + item.subtotal, 0);
  const total = subtotal + data.jasaServis;
  return {
    nomor: nomorBerikutnya(data.daftar, tanggal),
    tanggal,
    waktu: waktu.toISOString(),
    items,
    mekanik: data.mekanik,
    jasaServis: data.jasaServis,
    subtotal,
    total,
    tunai: data.tunai,
    kembalian: Math.max(0, data.tunai - total),
    status: STATUS_NOTA_LUNAS,
  };
}

/**
 * Tambahkan nota ke daftar tanpa pernah menduplikasi nomor. Bila nomor yang
 * sama sudah ada (mis. BAYAR ditekan dua kali untuk transaksi yang sama),
 * daftar lama dikembalikan apa adanya.
 */
export function tambahNota(daftar: NotaKasir[], nota: NotaKasir): NotaKasir[] {
  if (daftar.some((lama) => lama.nomor === nota.nomor)) return daftar;
  return [...daftar, nota];
}

/** Nota pada satu tanggal, urut dari transaksi paling awal. */
export function notaPadaTanggal(
  daftar: NotaKasir[],
  tanggal: string,
): NotaKasir[] {
  return daftar
    .filter((nota) => nota.tanggal === tanggal)
    .sort((a, b) => a.waktu.localeCompare(b.waktu));
}

/** Daftar tanggal yang punya nota, terbaru lebih dulu. */
export function tanggalNota(daftar: NotaKasir[]): string[] {
  const unik = new Set(daftar.map((nota) => nota.tanggal));
  return [...unik].sort((a, b) => b.localeCompare(a));
}

/** Ringkasan satu hari: banyak nota dan jumlah uangnya. */
export function ringkasanHarian(daftar: NotaKasir[]): {
  jumlahNota: number;
  total: number;
  totalItem: number;
} {
  return daftar.reduce(
    (ringkasan, nota) => ({
      jumlahNota: ringkasan.jumlahNota + 1,
      total: ringkasan.total + nota.total,
      totalItem:
        ringkasan.totalItem +
        nota.items.reduce((jumlah, item) => jumlah + item.qty, 0),
    }),
    { jumlahNota: 0, total: 0, totalItem: 0 },
  );
}
