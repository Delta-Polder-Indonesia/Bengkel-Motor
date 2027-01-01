import { useEffect, useRef, type ReactNode } from "react";
import { formatNominal, subtotalBaris } from "./kasir.utils";
import {
  kolomTagihanKasir,
  katalogKasirContoh,
  type ItemKasir,
  type KolomTagihanKasir,
} from "../../../data";
import styles from "./KasirTagihan.module.css";

const KELAS_RATA: Record<KolomTagihanKasir["rata"], string | undefined> = {
  kiri: undefined,
  tengah: styles.tengah,
  kanan: styles.kanan,
};

interface KasirTagihanProps {
  keranjang: ItemKasir[];
  indeksTerpilih: number;
  onTambah: (kode: string) => void;
  onPilihBaris: (indeks: number) => void;
  onUbahQty: (indeks: number) => void;
}

/**
 * Tabel tagihan kasir (kolom kiri) beserta baris input cepat di atasnya.
 * Memilih sparepart pada dropdown langsung menambahkannya ke tagihan,
 * sama seperti prototipe kasir.
 */
export function KasirTagihan({
  keranjang,
  indeksTerpilih,
  onTambah,
  onPilihBaris,
  onUbahQty,
}: KasirTagihanProps) {
  const selectRef = useRef<HTMLSelectElement>(null);

  // F1 memfokuskan dropdown pencarian barang, seperti prototipe.
  useEffect(() => {
    const padaTombol = (event: KeyboardEvent) => {
      if (event.key !== "F1") return;
      event.preventDefault();
      selectRef.current?.focus();
    };
    window.addEventListener("keydown", padaTombol);
    return () => window.removeEventListener("keydown", padaTombol);
  }, []);

  const isiKolom = (
    kolom: KolomTagihanKasir,
    item: ItemKasir,
    indeks: number,
  ): ReactNode => {
    switch (kolom.id) {
      case "no":
        return indeks + 1;
      case "kode":
        return item.kode;
      case "nama":
        return item.nama;
      case "kategori":
        return item.kategori;
      case "qty":
        return <span className={styles.kotakQty}>{item.qty}</span>;
      case "satuan":
        return item.satuan;
      case "harga":
        return formatNominal(item.harga);
      case "diskon":
        return item.diskon > 0 ? `${item.diskon}%` : "";
      case "subtotal":
        return formatNominal(subtotalBaris(item));
      default:
        return null;
    }
  };

  return (
    <section className={styles.wadahTabel} aria-label="Daftar barang yang dibeli">
      <div className={styles.barisCepat}>
        <label className={styles.labelCepat} htmlFor="kasir-pilih-barang">
          TAMBAH BARANG (F1):
        </label>
        <select
          id="kasir-pilih-barang"
          ref={selectRef}
          className={styles.pilihBarang}
          value=""
          onChange={(event) => {
            const kode = event.target.value;
            if (kode) onTambah(kode);
          }}
        >
          <option value="">-- Pilih Sparepart yang Dibeli --</option>
          {katalogKasirContoh.map((item) => (
            <option key={item.kode} value={item.kode}>
              {`${item.kode} - ${item.nama} (Rp ${formatNominal(item.harga)})`}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={styles.tombolTambah}
          onClick={() => {
            const kode = selectRef.current?.value ?? "";
            if (kode) onTambah(kode);
          }}
        >
          + Tambah
        </button>
      </div>

      <div className={styles.gulirTabel}>
        <table className={styles.tabel}>
          <colgroup>
            {kolomTagihanKasir.map((kolom) => (
              <col key={kolom.id} style={{ width: kolom.lebar }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {kolomTagihanKasir.map((kolom) => (
                <th
                  key={kolom.id}
                  scope="col"
                  className={KELAS_RATA[kolom.rata]}
                >
                  {kolom.judul}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {keranjang.length === 0 ? (
              <tr className={styles.barisKosong}>
                <td colSpan={kolomTagihanKasir.length}>
                  Belum ada barang. Pilih sparepart pada daftar di atas.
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
                    {kolomTagihanKasir.map((kolom) => (
                      <td key={kolom.id} className={KELAS_RATA[kolom.rata]}>
                        {isiKolom(kolom, item, indeks)}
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
