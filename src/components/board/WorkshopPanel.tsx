import { useState } from "react";
import styles from "./WorkshopPanel.module.css";

const merekOli = ["Mesran", "Enduro"] as const;

type MerekOli = (typeof merekOli)[number];

export function WorkshopPanel() {
  const [oliTerbuka, setOliTerbuka] = useState(false);
  const [merekTerpilih, setMerekTerpilih] = useState<MerekOli | null>(null);

  const pilihKategoriOli = () => {
    setMerekTerpilih(null);
    setOliTerbuka((terbuka) => !terbuka);
  };

  const judulDaftar = merekTerpilih ? `Oli ${merekTerpilih}` : "Semua Oli";

  return (
    <main className={styles.panelLayout} aria-label="Area inventaris Beranda">
      <nav className={styles.collectionPanel} aria-label="Navigasi jenis barang">
        <button
          className={styles.categoryButton}
          type="button"
          aria-expanded={oliTerbuka}
          onClick={pilihKategoriOli}
        >
          <span className={styles.chevron} aria-hidden="true">
            {oliTerbuka ? "⌄" : "›"}
          </span>
          <span>Oli</span>
        </button>

        {oliTerbuka && (
          <ul className={styles.subcategoryList}>
            {merekOli.map((merek) => (
              <li key={merek}>
                <button
                  className={`${styles.subcategoryButton} ${merekTerpilih === merek ? styles.selectedCategory : ""}`}
                  type="button"
                  aria-pressed={merekTerpilih === merek}
                  onClick={() => setMerekTerpilih(merek)}
                >
                  {merek}
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <section className={styles.contentPanel} aria-label="Daftar barang">
        <div className={styles.tableHeading}>
          <h2>{judulDaftar}</h2>
        </div>
        <div className={styles.tableViewport}>
          <table className={styles.inventoryTable}>
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Kode</th>
                <th scope="col">Nama Barang</th>
                <th scope="col">Tanggal Masuk</th>
                <th scope="col">Stok Masuk</th>
                <th scope="col">Sisa Stok</th>
                <th scope="col">Harga</th>
              </tr>
            </thead>
            <tbody />
          </table>
        </div>
      </section>
    </main>
  );
}
