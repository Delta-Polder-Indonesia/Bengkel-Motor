import { useState } from "react";
import styles from "./WorkshopPanel.module.css";

const merekOli = ["Mesran", "Enduro"] as const;

type MerekOli = (typeof merekOli)[number];

const barangContoh = [
  {
    no: 1,
    kode: "OLI-001",
    namaBarang: "Oli Mesin Matic 10W-30 0.8L",
    merekBarang: "AHM MPX1",
    tanggalMasuk: "2026-12-30",
    stokMasuk: 24,
    sisaStok: 24,
    harga: 58000,
  },
  {
    no: 2,
    kode: "OLI-002",
    namaBarang: "Oli Mesin Bebek 20W-40 1L",
    merekBarang: "Shell Advance",
    tanggalMasuk: "2026-12-30",
    stokMasuk: 18,
    sisaStok: 18,
    harga: 62000,
  },
  {
    no: 3,
    kode: "OLI-004",
    namaBarang: "Oli Gardan Matic 120ml",
    merekBarang: "Federal",
    tanggalMasuk: "2026-12-30",
    stokMasuk: 40,
    sisaStok: 40,
    harga: 22000,
  },
  {
    no: 4,
    kode: "REM-001",
    namaBarang: "Kampas Rem Depan Cakram",
    merekBarang: "Nissin",
    tanggalMasuk: "2026-12-30",
    stokMasuk: 15,
    sisaStok: 15,
    harga: 75000,
  },
  {
    no: 5,
    kode: "FLT-001",
    namaBarang: "Filter Udara Kering",
    merekBarang: "Aspira",
    tanggalMasuk: "2026-12-30",
    stokMasuk: 12,
    sisaStok: 12,
    harga: 52000,
  },
  {
    no: 6,
    kode: "BTR-001",
    namaBarang: "Aki Kering MF 12V 5Ah",
    merekBarang: "GS Astra",
    tanggalMasuk: "2026-12-30",
    stokMasuk: 8,
    sisaStok: 8,
    harga: 215000,
  },
] as const;

const formatRupiah = (nilai: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(nilai);

export function WorkshopPanel() {
  const [oliTerbuka, setOliTerbuka] = useState(false);
  const [merekTerpilih, setMerekTerpilih] = useState<MerekOli | null>(null);

  const pilihKategoriOli = () => {
    setMerekTerpilih(null);
    setOliTerbuka((terbuka) => !terbuka);
  };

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
        <div className={styles.tableViewport}>
          <table className={styles.inventoryTable}>
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Kode</th>
                <th scope="col">Nama Barang</th>
                <th scope="col">Merk Barang</th>
                <th scope="col">Tanggal Masuk</th>
                <th scope="col">Stok Masuk</th>
                <th scope="col">Sisa Stok</th>
                <th scope="col">Harga</th>
              </tr>
            </thead>
            <tbody>
              {barangContoh.map((barang) => (
                <tr key={barang.kode}>
                  <td>{barang.no}</td>
                  <td>{barang.kode}</td>
                  <td>{barang.namaBarang}</td>
                  <td>{barang.merekBarang}</td>
                  <td>{barang.tanggalMasuk}</td>
                  <td>{barang.stokMasuk}</td>
                  <td>{barang.sisaStok}</td>
                  <td>{formatRupiah(barang.harga)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
