import {
  formatTanggal,
  IDENTITAS_NOTA,
  PAJAK_KASIR,
  TANPA_SERVIS,
  tanggalHariIni,
  type ItemKasir,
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

/** Subtotal satu baris setelah diskon item dan pajak. */
export function subtotalBaris(
  item: ItemKasir,
  pajak: number = PAJAK_KASIR,
): number {
  return Math.round(
    item.harga * item.qty * (1 - item.diskon / 100) * (1 + pajak),
  );
}

/** Subtotal seluruh barang (setelah diskon dan pajak). */
export function hitungSubtotal(
  keranjang: ItemKasir[],
  pajak: number = PAJAK_KASIR,
): number {
  return keranjang.reduce(
    (total, item) => total + subtotalBaris(item, pajak),
    0,
  );
}

/** Total tagihan: subtotal barang ditambah biaya jasa servis. */
export function hitungTotal(
  keranjang: ItemKasir[],
  jasaServis: number,
  pajak: number = PAJAK_KASIR,
): number {
  return hitungSubtotal(keranjang, pajak) + jasaServis;
}

/** Jumlah qty seluruh baris tagihan. */
export function hitungTotalQty(keranjang: ItemKasir[]): number {
  return keranjang.reduce((total, item) => total + item.qty, 0);
}

interface DataStruk {
  keranjang: ItemKasir[];
  jasaServis: number;
  tunai: number;
  mekanik: string;
  status: string;
  /** Tarif pajak yang dipakai saat nota dicetak. */
  pajak?: number;
}

/** Teks nota transaksi untuk pratinjau cetak dan cetak ulang. */
export function buatStruk({
  keranjang,
  jasaServis,
  tunai,
  mekanik,
  status,
  pajak = PAJAK_KASIR,
}: DataStruk): string {
  const subtotal = hitungSubtotal(keranjang, pajak);
  const total = hitungTotal(keranjang, jasaServis, pajak);
  const kembali = Math.max(0, tunai - total);
  const garis = "--------------------------------------";

  const daftarBarang =
    keranjang.length > 0
      ? keranjang
          .map(
            (item) =>
              `${item.nama}\n  ${item.qty} ${item.satuan} x ${formatNominal(item.harga)} = Rp ${formatNominal(subtotalBaris(item, pajak))}`,
          )
          .join("\n")
      : "(Tidak ada pembelian barang)";

  const barisServis =
    mekanik === TANPA_SERVIS
      ? "LAYANAN       : Tanpa Servis"
      : `MEKANIK       : ${mekanik}\nJASA SERVIS   : Rp ${formatNominal(jasaServis)}`;

  return `======================================
       ${IDENTITAS_NOTA.namaBengkel}
======================================
Tanggal : ${formatTanggal(tanggalHariIni())}
Status  : ${status}
${garis}
${daftarBarang}
${garis}
SUBTOTAL PART : Rp ${formatNominal(subtotal)}
${barisServis}
TOTAL TAGIHAN : Rp ${formatNominal(total)}
TUNAI DITERIMA: Rp ${formatNominal(tunai)}
KEMBALIAN     : Rp ${formatNominal(kembali)}
${garis}
${IDENTITAS_NOTA.penutup}
======================================`;
}
