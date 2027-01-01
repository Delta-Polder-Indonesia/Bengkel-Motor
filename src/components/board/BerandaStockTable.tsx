import type { BarangBeranda, BerandaColumn } from "../../data";
import styles from "./BerandaStockTable.module.css";

interface BerandaStockTableProps {
  barang: BarangBeranda[];
  columns: BerandaColumn[];
  selectedCode: string | null;
  onSelect: (item: BarangBeranda) => void;
  /** Klik nama barang menambahkan barang tersebut ke tabel kasir. */
  onTambahKeKasir?: (item: BarangBeranda) => void;
}

const DEFAULT_COLUMN_WEIGHT = 0.12;

function columnWeight(column: BerandaColumn): number {
  return column.weight ?? DEFAULT_COLUMN_WEIGHT;
}

/**
 * Tabel native untuk skema Stock Barang yang diterbitkan ke Beranda.
 * Nilai sel dibaca per id kolom, sehingga judul dan isinya selalu sepasang
 * dengan skema yang sama seperti tabel atas.
 */
export function BerandaStockTable({
  barang,
  columns,
  selectedCode,
  onSelect,
  onTambahKeKasir,
}: BerandaStockTableProps) {
  const totalWeight = columns.reduce((total, column) => total + columnWeight(column), 0);

  return (
    <div className={styles.tableScroll}>
      <table
        className={styles.table}
        aria-label="Daftar sparepart"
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
                className={column.numeric ? styles.numericHeader : undefined}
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
                  {columns.map((column) => {
                    const value = item.cells?.[column.id] ?? "";
                    const cellClass = column.field === "name"
                      ? styles.itemName
                      : column.field === "stock"
                        ? `${styles.stockCell} ${item.stok <= 5 ? styles.stockLow : ""}`
                        : column.field === "price"
                          ? styles.priceCell
                          : undefined;
                    return (
                      <td key={column.id} role="cell" className={cellClass}>
                        {column.field === "name" ? (
                          <button
                            type="button"
                            className={styles.tombolNama}
                            onClick={(event) => {
                              event.stopPropagation();
                              onSelect(item);
                              onTambahKeKasir?.(item);
                            }}
                          >
                            {value}
                          </button>
                        ) : column.field === "code" ? (
                          <span className={styles.kodeBadge}>{value}</span>
                        ) : (
                          value
                        )}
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
