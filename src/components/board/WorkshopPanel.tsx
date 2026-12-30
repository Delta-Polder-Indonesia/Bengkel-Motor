import { useMemo, useState } from "react";
// Data hanya diambil lewat pintu data (../../data).
import {
  barangContoh,
  formatRupiah,
  formatTanggal,
  labelKategori,
  merekBarang,
} from "../../data";
import { FilterNav, bangunPohonNav, samaJalur } from "./FilterNav";
import styles from "./WorkshopPanel.module.css";

const JUMLAH_KOLOM = 9;

/**
 * WorkshopPanel — isi Beranda: tangga filter di kiri dan tabel inventaris
 * di kanan. Panel dikunci setinggi layar; bila barang banyak, tabel
 * discroll vertikal di dalam panelnya. Data masih statis (tahap template).
 */
export function WorkshopPanel() {
  const pohonNav = useMemo(() => bangunPohonNav(barangContoh), []);
  const [jalurTerpilih, setJalurTerpilih] = useState<string[]>([]);
  const [terbuka, setTerbuka] = useState<ReadonlySet<string>>(() => new Set());

  const barangTampilan = barangContoh.filter((barang) =>
    jalurTerpilih.every((segmen, i) => barang.jalur[i] === segmen),
  );

  /** Klik satu titik: buka/tutup titik itu, lalu turun satu level bila
   *  titik yang diklik memang sudah dipilih. */
  const pilihJalur = (jalur: string[]) => {
    const kunci = jalur.join(" / ");
    setTerbuka((lama) => {
      const baru = new Set(lama);
      if (baru.has(kunci)) {
        baru.delete(kunci);
      } else {
        baru.add(kunci);
      }
      return baru;
    });
    setJalurTerpilih((lama) =>
      samaJalur(lama, jalur) ? jalur.slice(0, -1) : jalur,
    );
  };

  const pilihSemua = () => setJalurTerpilih([]);

  const labelFilter = jalurTerpilih.length ? jalurTerpilih.join(" › ") : null;

  return (
    <main className={styles.panelLayout}>
      <div className={styles.boardGrid}>
        <div className={styles.collectionPanel}>
          <FilterNav
            pohon={pohonNav}
            jalurTerpilih={jalurTerpilih}
            terbuka={terbuka}
            onPilih={pilihJalur}
            onSemua={pilihSemua}
          />
        </div>

        <section className={styles.contentPanel} aria-label="Daftar barang">
          <div className={styles.tableViewport}>
            <table className={styles.inventoryTable}>
              <caption className={styles.tableCaption}>
                {labelFilter
                  ? `Daftar barang untuk ${labelFilter}`
                  : "Seluruh barang bengkel"}
              </caption>
              <colgroup>
                <col className={styles.colNo} />
                <col className={styles.colKode} />
                <col className={styles.colNama} />
                <col className={styles.colKategori} />
                <col className={styles.colMerk} />
                <col className={styles.colTanggal} />
                <col className={styles.colStok} />
                <col className={styles.colSisa} />
                <col className={styles.colHarga} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">No.</th>
                  <th scope="col">Kode</th>
                  <th scope="col">Nama Barang</th>
                  <th scope="col">Kategori</th>
                  <th scope="col">Merk Barang</th>
                  <th scope="col">Tanggal Masuk</th>
                  <th scope="col">Stok Masuk</th>
                  <th scope="col">Sisa Stok</th>
                  <th scope="col">Harga</th>
                </tr>
              </thead>
              <tbody>
                {barangTampilan.map((barang, indeks) => (
                  <tr key={barang.kode}>
                    <td>{indeks + 1}</td>
                    <td>{barang.kode}</td>
                    <td>{barang.nama}</td>
                    <td>{labelKategori(barang)}</td>
                    <td>{merekBarang(barang)}</td>
                    <td>{formatTanggal(barang.tanggalMasuk)}</td>
                    <td>{barang.stokMasuk}</td>
                    <td>{barang.sisaStok}</td>
                    <td>{formatRupiah(barang.harga)}</td>
                  </tr>
                ))}
                {barangTampilan.length === 0 && (
                  <tr>
                    <td className={styles.emptyCell} colSpan={JUMLAH_KOLOM}>
                      Tidak ada barang pada filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
