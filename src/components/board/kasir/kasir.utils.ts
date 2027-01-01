import {
  barisKepalaNota,
  formatTanggal,
  IDENTITAS_NOTA,
  jamLokal,
  TANPA_SERVIS,
  tanggalHariIni,
  type ItemKasir,
  type NotaKasir,
  type ProfilBengkel,
} from "../../../data";

/** Angka dengan pemisah ribuan gaya Indonesia, tanpa simbol mata uang. */
export function formatNominal(nilai: number): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
    Math.round(nilai),
  );
}

/** Ambil digit dari teks bebas (mis. "Rp 54.000" menjadi 54000). */
export function ambilDigit(teks: string): number {
  const digit = teks.replace(/\D/g, "");
  return digit ? Number.parseInt(digit, 10) : 0;
}

/** Subtotal satu baris: harga jual dikali jumlah beli (bebas pajak). */
export function subtotalBaris(item: ItemKasir): number {
  return Math.round(item.harga * item.qty);
}

/** Subtotal seluruh barang pada tagihan. */
export function hitungSubtotal(keranjang: ItemKasir[]): number {
  return keranjang.reduce((total, item) => total + subtotalBaris(item), 0);
}

/** Total tagihan: subtotal barang ditambah biaya jasa servis. */
export function hitungTotal(
  keranjang: ItemKasir[],
  jasaServis: number,
): number {
  return hitungSubtotal(keranjang) + jasaServis;
}

/** Jumlah qty seluruh baris tagihan. */
export function hitungTotalQty(keranjang: ItemKasir[]): number {
  return keranjang.reduce((total, item) => total + item.qty, 0);
}

interface BarisStruk {
  nama: string;
  qty: number;
  satuan: string;
  harga: number;
  subtotal: number;
}

interface DataStruk {
  baris: BarisStruk[];
  mekanik: string;
  jasaServis: number;
  subtotal: number;
  total: number;
  tunai: number;
  kembalian: number;
  status: string;
  /** Tanggal bentuk YYYY-MM-DD yang dicetak pada nota. */
  tanggal: string;
  /** Nomor nota; kosong pada cetak estimasi sebelum bayar. */
  nomor?: string;
  /** Jam transaksi bentuk HH:MM; kosong pada cetak estimasi. */
  jam?: string;
  /** Profil bengkel dari tab Sistem; kosong berarti memakai identitas bawaan. */
  profil?: ProfilBengkel;
}

/**
 * Satu-satunya penyusun teks nota. Dipakai cetak estimasi (dari keranjang)
 * dan cetak ulang (dari catatan tersimpan), sehingga struk hasil cetak
 * ulang selalu sama dengan struk saat transaksi lunas.
 */
function susunStruk(data: DataStruk): string {
  const garis = "--------------------------------------";
  const daftarBarang =
    data.baris.length > 0
      ? data.baris
          .map(
            (item) =>
              `${item.nama}\n  ${item.qty} ${item.satuan} x ${formatNominal(item.harga)} = Rp ${formatNominal(item.subtotal)}`,
          )
          .join("\n")
      : "(Tidak ada pembelian barang)";

  const barisServis =
    data.mekanik === TANPA_SERVIS
      ? "LAYANAN       : Tanpa Servis"
      : `MEKANIK       : ${data.mekanik}\nJASA SERVIS   : Rp ${formatNominal(data.jasaServis)}`;

  const barisNomor = data.nomor
    ? `\nNo Nota : ${data.nomor}${data.jam ? `  (${data.jam})` : ""}`
    : "";

  // Kepala nota mengikuti profil bengkel di tab Sistem; nama, alamat, dan
  // kontak hanya tampil bila sudah diisi.
  const kepala = data.profil
    ? barisKepalaNota(data.profil)
    : [IDENTITAS_NOTA.namaBengkel];
  const blokKepala = kepala.map((baris) => `       ${baris}`).join("\n");

  return `======================================
${blokKepala}
======================================
Tanggal : ${formatTanggal(data.tanggal)}${barisNomor}
Status  : ${data.status}
${garis}
${daftarBarang}
${garis}
SUBTOTAL PART : Rp ${formatNominal(data.subtotal)}
${barisServis}
TOTAL TAGIHAN : Rp ${formatNominal(data.total)}
TUNAI DITERIMA: Rp ${formatNominal(data.tunai)}
KEMBALIAN     : Rp ${formatNominal(data.kembalian)}
${garis}
${IDENTITAS_NOTA.penutup}
======================================`;
}

interface DataStrukKeranjang {
  keranjang: ItemKasir[];
  jasaServis: number;
  tunai: number;
  mekanik: string;
  status: string;
  profil?: ProfilBengkel;
}

/** Teks nota dari isi keranjang, dipakai untuk pratinjau estimasi biaya. */
export function buatStruk({
  keranjang,
  jasaServis,
  tunai,
  mekanik,
  status,
  profil,
}: DataStrukKeranjang): string {
  const total = hitungTotal(keranjang, jasaServis);
  return susunStruk({
    baris: keranjang.map((item) => ({
      nama: item.nama,
      qty: item.qty,
      satuan: item.satuan,
      harga: item.harga,
      subtotal: subtotalBaris(item),
    })),
    mekanik,
    jasaServis,
    subtotal: hitungSubtotal(keranjang),
    total,
    tunai,
    kembalian: Math.max(0, tunai - total),
    status,
    tanggal: tanggalHariIni(),
    profil,
  });
}

/**
 * Teks nota dari catatan tersimpan. Hanya membaca data, sehingga cetak
 * ulang tidak mengubah stok, keranjang, maupun isi riwayat.
 */
export function strukDariNota(
  nota: NotaKasir,
  profil?: ProfilBengkel,
): string {
  return susunStruk({
    baris: nota.items.map((item) => ({
      nama: item.nama,
      qty: item.qty,
      satuan: item.satuan,
      harga: item.harga,
      subtotal: item.subtotal,
    })),
    mekanik: nota.mekanik,
    jasaServis: nota.jasaServis,
    subtotal: nota.subtotal,
    total: nota.total,
    tunai: nota.tunai,
    kembalian: nota.kembalian,
    status: nota.status,
    tanggal: nota.tanggal,
    nomor: nota.nomor,
    jam: jamLokal(nota.waktu),
    profil,
  });
}
