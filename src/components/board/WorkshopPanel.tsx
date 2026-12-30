import { useMemo, useState } from "react";
// Data hanya diambil lewat pintu data (../../data).
import { barangContoh, formatRupiah, labelKategori, merekBarang } from "../../data";
import {
  FilterNav,
  bangunPohonNav,
  kumpulkanJalurKategori,
  samaJalur,
} from "./FilterNav";
import styles from "./WorkshopPanel.module.css";

const JUMLAH_KOLOM = 7;

/**
 * WorkshopPanel — isi Beranda: tangga filter di kiri dan tabel inventaris
 * di kanan. Panel dikunci setinggi layar; bila barang banyak, tabel
 * discroll vertikal di dalam panelnya. Data masih statis (tahap template).
 *
 * Tabel ini untuk tampilan penjualan, sehingga kolom Tanggal Masuk dan
 * Stok Masuk tidak ditampilkan (dipakai di modul database nanti).
 */
interface WorkshopPanelProps {
  kataKunci: string;
}

export function WorkshopPanel({ kataKunci }: WorkshopPanelProps) {
  const pohonNav = useMemo(() => bangunPohonNav(barangContoh), []);
  const jalurKategori = useMemo(
    () => kumpulkanJalurKategori(pohonNav),
    [pohonNav],
  );
  const [jalurTerpilih, setJalurTerpilih] = useState<string[]>([]);
  const [terbuka, setTerbuka] = useState<ReadonlySet<string>>(
    () => new Set(jalurKategori),
  );
  const semuaTerbuka =
    jalurKategori.length > 0 &&
    jalurKategori.every((kunci) => terbuka.has(kunci));

  const kataKunciNormal = kataKunci.trim().toLocaleLowerCase("id-ID");
  const barangTampilan = barangContoh.filter((barang) => {
    const cocokFilter = jalurTerpilih.every(
      (segmen, i) => barang.jalur[i] === segmen,
    );
    const bidangPencarian = [
      barang.kode,
      barang.nama,
      labelKategori(barang),
      merekBarang(barang),
      ...barang.jalur,
    ].map((nilai) => nilai.toLocaleLowerCase("id-ID"));
    const cocokPencarian = bidangPencarian.some((nilai) =>
      nilai.includes(kataKunciNormal),
    );
    return cocokFilter && cocokPencarian;
  });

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

  const toggleSemua = () => {
    setTerbuka(semuaTerbuka ? new Set<string>() : new Set(jalurKategori));
  };

  const labelFilter = jalurTerpilih.length ? jalurTerpilih.join(" › ") : null;

  return (
    <main className={styles.panelLayout}>
      <div className={styles.boardGrid}>
        <div className={styles.collectionPanel}>
          <FilterNav
            pohon={pohonNav}
            jalurTerpilih={jalurTerpilih}
            terbuka={terbuka}
            semuaTerbuka={semuaTerbuka}
            onPilih={pilihJalur}
            onSemua={pilihSemua}
            onToggleSemua={toggleSemua}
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
                  <th scope="col">Stok</th>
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
                    <td>{barang.sisaStok}</td>
                    <td>{formatRupiah(barang.harga)}</td>
                  </tr>
                ))}
                {barangTampilan.length === 0 && (
                  <tr>
                    <td className={styles.emptyCell} colSpan={JUMLAH_KOLOM}>
                      {kataKunciNormal
                        ? "Tidak ada barang yang cocok dengan pencarian."
                        : "Tidak ada barang pada filter ini."}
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
