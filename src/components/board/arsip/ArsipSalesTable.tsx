import { formatRupiah, type ArsipTransaksi } from "../../../data";
import styles from "./ArsipSalesTable.module.css";

interface ArsipSalesTableProps {
  sales: ArsipTransaksi[];
  activeTitle: string;
  totalRevenue: number;
}

/** Ringkasan dan tabel transaksi pada folder arsip yang aktif. */
export function ArsipSalesTable({ sales, activeTitle, totalRevenue }: ArsipSalesTableProps) {
  return (
    <section className={styles.salesViewport}>
      <div className={styles.viewportHeader}>
        <div className={styles.viewportTitle}>
          <span className={styles.recIndicator}><span className={styles.recDot} aria-hidden="true" />ARSIP AKTIF</span>
          <strong>{activeTitle}</strong>
        </div>
        <div className={styles.summaryPills}>
          <span className={styles.pill}>Total Nota: <b>{sales.length}</b></span>
          <span className={styles.pill}>Omzet Tampil: <b>{formatRupiah(totalRevenue)}</b></span>
        </div>
      </div>
      <div className={styles.tableWrapper}>
        <table className={styles.salesTable}>
          <thead>
            <tr>
              <th scope="col">No</th>
              <th scope="col">No. Nota</th>
              <th scope="col">Tanggal &amp; Jam</th>
              <th scope="col">No. Polisi / Motor</th>
              <th scope="col">Kategori</th>
              <th scope="col">Item / Jasa Bengkel</th>
              <th scope="col">Qty</th>
              <th scope="col">Mekanik</th>
              <th scope="col" className={styles.priceHeader}>Total Harga</th>
            </tr>
          </thead>
          <tbody>
            {sales.length === 0 ? (
              <tr>
                <td colSpan={9} className={styles.emptyTable}>
                  Tidak ada catatan penjualan pada folder tanggal/kategori ini. Pilih tanggal lain di kalender.
                </td>
              </tr>
            ) : sales.map((item, index) => (
              <tr key={item.id}>
                <td className={styles.numberCell}>{index + 1}</td>
                <td className={styles.invoiceNumber}>{item.id}</td>
                <td>{item.date} <span className={styles.secondaryText}>{item.time}</span></td>
                <td className={styles.motorCell}>{item.motor}</td>
                <td><span className={styles.categoryBadge}>{item.category}</span></td>
                <td>{item.item}</td>
                <td>{item.qty}</td>
                <td>{item.mechanic}</td>
                <td className={styles.priceCell}>{formatRupiah(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
