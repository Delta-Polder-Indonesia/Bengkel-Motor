import type { ReactNode } from "react";
import { formatNominal, subtotalBaris } from "./kasir.utils";
import {
  KOLOM_BERANDA_AWAL,
  kolomTransaksiKasir,
  PAJAK_KASIR,
  type BerandaColumn,
  type ItemKasir,
  type KolomTransaksiKasir,
} from "../../../data";
import styles from "./KasirTagihan.module.css";

const DEFAULT_COLUMN_WEIGHT = 0.12;

function bobotKolom(kolom: BerandaColumn): number {
  return kolom.weight ?? DEFAULT_COLUMN_WEIGHT;
}

interface KasirTagihanProps {
  keranjang: ItemKasir[];
  indeksTerpilih: number;
  /** Skema kolom Beranda; judul dan urutannya dipakai apa adanya. */
  kolomBeranda?: BerandaColumn[];
  /** Tarif pajak untuk kolom Subtotal+Tax. */
  pajak?: number;
  onPilihBaris: (indeks: number) => void;
  onUbahQty: (indeks: number) => void;
}

/**
 * Tabel tagihan kasir. Kolom identitasnya memakai skema kolom Beranda yang
 * sama persis (judul, urutan, dan lebar proporsional), lalu ditambah empat
 * kolom transaksi: Qty, Satuan, Disc%, dan Subtotal+Tax.
 */
export function KasirTagihan({
  keranjang,
  indeksTerpilih,
  kolomBeranda = KOLOM_BERANDA_AWAL,
  pajak = PAJAK_KASIR,
  onPilihBaris,
  onUbahQty,
}: KasirTagihanProps) {
  const totalBobot = kolomBeranda.reduce(
    (total, kolom) => total + bobotKolom(kolom),
    0,
  );

  const isiKolomBeranda = (
    kolom: BerandaColumn,
    item: ItemKasir,
    indeks: number,
  ): ReactNode => {
    if (kolom.nomor) return indeks + 1;
    if (kolom.field === "name") return item.nama;
    return item.cells[kolom.id] ?? "";
  };

  const isiKolomTransaksi = (
    kolom: KolomTransaksiKasir,
    item: ItemKasir,
  ): ReactNode => {
    switch (kolom.id) {
      case "qty":
        return <span className={styles.kotakQty}>{item.qty}</span>;
      case "satuan":
        return item.satuan;
      case "diskon":
        return item.diskon > 0 ? `${item.diskon}%` : "";
      case "subtotal":
        return formatNominal(subtotalBaris(item, pajak));
      default:
        return null;
    }
  };

  const jumlahKolom = kolomBeranda.length + kolomTransaksiKasir.length;

  return (
    <section className={styles.wadahTabel} aria-label="Daftar barang yang dibeli">
      <div className={styles.gulirTabel}>
        <table className={styles.tabel}>
          <colgroup>
            {kolomBeranda.map((kolom) => (
              <col
                key={kolom.id}
                style={{
                  width: `${(bobotKolom(kolom) / totalBobot) * 100}%`,
                }}
              />
            ))}
            {kolomTransaksiKasir.map((kolom) => (
              <col key={kolom.id} style={{ width: kolom.lebar }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {kolomBeranda.map((kolom) => (
                <th
                  key={kolom.id}
                  scope="col"
                  className={kolom.numeric ? styles.kanan : undefined}
                >
                  {kolom.title}
                </th>
              ))}
              {kolomTransaksiKasir.map((kolom) => (
                <th
                  key={kolom.id}
                  scope="col"
                  className={
                    kolom.rata === "kanan"
                      ? styles.kanan
                      : kolom.rata === "tengah"
                        ? styles.tengah
                        : undefined
                  }
                >
                  {kolom.judul}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {keranjang.length === 0 ? (
              <tr className={styles.barisKosong}>
                <td colSpan={jumlahKolom}>
                  Belum ada barang. Klik nama barang di Beranda untuk
                  memasukkannya ke tabel kasir.
                </td>
              </tr>
            ) : (
              keranjang.map((item, indeks) => {
                const terpilih = indeks === indeksTerpilih;
                return (
                  <tr
                    key={item.kode}
                    className={terpilih ? styles.barisTerpilih : undefined}
                    aria-selected={terpilih}
                    tabIndex={0}
                    onClick={() => onPilihBaris(indeks)}
                    onDoubleClick={() => onUbahQty(indeks)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onUbahQty(indeks);
                      }
                    }}
                  >
                    {kolomBeranda.map((kolom) => (
                      <td
                        key={kolom.id}
                        className={kolom.numeric ? styles.kanan : undefined}
                      >
                        {isiKolomBeranda(kolom, item, indeks)}
                      </td>
                    ))}
                    {kolomTransaksiKasir.map((kolom) => (
                      <td
                        key={kolom.id}
                        className={
                          kolom.rata === "kanan"
                            ? styles.kanan
                            : kolom.rata === "tengah"
                              ? styles.tengah
                              : undefined
                        }
                      >
                        {isiKolomTransaksi(kolom, item)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
