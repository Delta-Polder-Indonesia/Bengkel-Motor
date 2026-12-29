import { useState } from "react";
import styles from "./WorkshopPanel.module.css";

type ModuleId =
  | "work-orders"
  | "customers"
  | "vehicles"
  | "inventory"
  | "purchases"
  | "transactions";

interface ModuleDefinition {
  id: ModuleId;
  title: string;
  description: string;
  columns: string[];
}

const MODULES: readonly ModuleDefinition[] = [
  {
    id: "work-orders",
    title: "Perintah Kerja",
    description: "Penerimaan kendaraan, pemeriksaan, dan progres servis.",
    columns: ["No. Servis", "Pelanggan", "Kendaraan", "Keluhan", "Status", "Tanggal"],
  },
  {
    id: "customers",
    title: "Pelanggan",
    description: "Daftar pelanggan dan informasi kontak.",
    columns: ["Nama Pelanggan", "No. Telepon", "Jumlah Kendaraan", "Terakhir Berkunjung"],
  },
  {
    id: "vehicles",
    title: "Kendaraan",
    description: "Data motor dan riwayat perawatan setiap kendaraan.",
    columns: ["Nomor Polisi", "Pelanggan", "Merek / Tipe", "Tahun", "Servis Terakhir"],
  },
  {
    id: "inventory",
    title: "Sparepart",
    description: "Persediaan suku cadang dan pemantauan stok.",
    columns: ["Kode Barang", "Nama Sparepart", "Merek", "Stok", "Harga Jual"],
  },
  {
    id: "purchases",
    title: "Pembelian",
    description: "Pencatatan barang masuk dan pembelian dari pemasok.",
    columns: ["No. Pembelian", "Pemasok", "Jumlah Item", "Total", "Tanggal"],
  },
  {
    id: "transactions",
    title: "Transaksi",
    description: "Pembayaran servis, penjualan, dan arus kas bengkel.",
    columns: ["No. Transaksi", "Keterangan", "Pelanggan", "Metode", "Total", "Tanggal"],
  },
];

export function WorkshopPanel() {
  const [activeModule, setActiveModule] = useState<ModuleId>("work-orders");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const selectedModule = MODULES.find((module) => module.id === activeModule) ?? MODULES[0];

  return (
    <main className={styles.panelLayout} aria-label="Panel operasional bengkel">
      <aside className={styles.collectionPanel} aria-label="Kategori data bengkel">
        <div className={styles.panelHeading}>
          <h1>Ruang Kerja</h1>
          <p>Pusat data dan aktivitas bengkel</p>
        </div>

        <nav className={styles.moduleList} aria-label="Modul bengkel">
          {MODULES.map((module) => {
            const isActive = module.id === activeModule;
            return (
              <button
                key={module.id}
                type="button"
                className={`${styles.moduleItem} ${isActive ? styles.moduleItemActive : ""}`}
                onClick={() => {
                  setActiveModule(module.id);
                  setSearch("");
                  setStatus("all");
                }}
                aria-current={isActive ? "page" : undefined}
              >
                <span className={styles.moduleItemText}>
                  <span className={styles.moduleTitle}>{module.title}</span>
                  <span className={styles.moduleDescription}>{module.description}</span>
                </span>
                <span className={styles.moduleCount}>0</span>
              </button>
            );
          })}
        </nav>

        <div className={styles.collectionFooter}>
          <span className={styles.footerLabel}>DATA TERSIMPAN</span>
          <strong>0 catatan</strong>
        </div>
      </aside>

      <section className={styles.contentPanel} aria-labelledby="content-title">
        <div className={styles.contentHeader}>
          <div className={styles.contentTitleGroup}>
            <h2 id="content-title">{selectedModule.title}</h2>
            <p>{selectedModule.description}</p>
          </div>
          <span className={styles.dataCount}>0 data</span>
        </div>

        <div className={styles.toolbar}>
          <label className={styles.searchBox}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Cari ${selectedModule.title.toLowerCase()}...`}
              aria-label={`Cari ${selectedModule.title.toLowerCase()}`}
            />
          </label>

          <label className={styles.filterControl}>
            <span className={styles.visuallyHidden}>Filter status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">Semua status</option>
              <option value="waiting">Menunggu</option>
              <option value="progress">Dikerjakan</option>
              <option value="done">Selesai</option>
            </select>
          </label>
        </div>

        <div className={styles.tableFrame}>
          <div className={styles.tableScroll}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th className={styles.numberColumn}>#</th>
                  {selectedModule.columns.map((column) => <th key={column}>{column}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={selectedModule.columns.length + 1}>
                    <div className={styles.emptyState}>
                      <span className={styles.emptyMark} aria-hidden="true">—</span>
                      <strong>
                        {search || status !== "all"
                          ? "Tidak ada data yang sesuai"
                          : `Belum ada data ${selectedModule.title.toLowerCase()}`}
                      </strong>
                      <span>
                        Data akan muncul di sini setelah aktivitas bengkel mulai dicatat.
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <footer className={styles.tableFooter}>
          <span>Menampilkan 0 dari 0 data</span>
          <div className={styles.pagination}>
            <button type="button" disabled>Sebelumnya</button>
            <span>Halaman 1</span>
            <button type="button" disabled>Berikutnya</button>
          </div>
        </footer>
      </section>
    </main>
  );
}
