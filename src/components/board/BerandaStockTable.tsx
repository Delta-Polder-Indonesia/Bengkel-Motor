import type { BarangBeranda, BerandaColumn } from "../../data";
import styles from "./BerandaStockTable.module.css";

interface BerandaStockTableProps {
  barang: BarangBeranda[];
  columns: BerandaColumn[];
  selectedCode: string | null;
  onSelect: (item: BarangBeranda) => void;
}

// Proporsi sama dengan tabel Stock Barang agar skema yang diterbitkan
// tetap terlihat konsisten antara kedua panel.
const COLUMN_WEIGHTS = [0.0823, 0.1346, 0.2566, 0.1480, 0.0959, 0.1404, 0.1421];
const DEFAULT_COLUMN_WEIGHT = COLUMN_WEIGHTS[6];

function columnWeight(column: BerandaColumn): number {
  if (column.sourceIndex === null) return DEFAULT_COLUMN_WEIGHT;
  return COLUMN_WEIGHTS[column.sourceIndex] ?? DEFAULT_COLUMN_WEIGHT;
}

function isNumericColumn(column: BerandaColumn): boolean {
  return column.sourceIndex === 4 || column.sourceIndex === 5;
}

/** Tabel native untuk skema Stock Barang yang diterbitkan ke Beranda. */
export function BerandaStockTable({
  barang,
  columns,
  selectedCode,
  onSelect,
}: BerandaStockTableProps) {
  const totalWeight = columns.reduce((total, column) => total + columnWeight(column), 0);

  return (
    <div className={styles.tableScroll}>
      <table
        className={styles.table}
        aria-label="Daftar sparepart dan jasa"
        style={{ minWidth: Math.max(680, columns.length * 128) }}
      >
        <colgroup>
          {columns.map((column) => (
            <col
              key={column.id}
              style={{ width: `${(columnWeight(column) / totalWeight) * 100}%` }}
            />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                role="columnheader"
                className={isNumericColumn(column) ? styles.numericHeader : undefined}
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody id="barangTableBody">
          {barang.length === 0 ? (
            <tr className={styles.emptyRow}>
              <td colSpan={columns.length} className={styles.emptyCell}>
                Sparepart tidak ditemukan. Coba kata kunci lain atau klik Reset.
              </td>
            </tr>
          ) : (
            barang.map((item) => {
              const selected = selectedCode === item.kode;
              return (
                <tr
                  key={item.kode}
                  className={`${styles.row} ${selected ? styles.selected : ""}`}
                  role="row"
                  tabIndex={0}
                  aria-selected={selected}
                  onClick={() => onSelect(item)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(item);
                    }
                  }}
                >
                  {columns.map((column, columnIndex) => {
                    const value = item.cells?.[columnIndex] ?? "";
                    const cellClass = column.sourceIndex === 2
                      ? styles.itemName
                      : column.sourceIndex === 4
                        ? `${styles.stockCell} ${item.stok <= 5 ? styles.stockLow : ""}`
                        : column.sourceIndex === 5
                          ? styles.priceCell
                          : undefined;
                    return (
                      <td
                        key={column.id}
                        role="cell"
                        className={cellClass}
                        title={column.sourceIndex === 2 ? value : undefined}
                      >
                        {column.sourceIndex === 1
                          ? <span className={styles.codeBadge}>{value}</span>
                          : value}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
