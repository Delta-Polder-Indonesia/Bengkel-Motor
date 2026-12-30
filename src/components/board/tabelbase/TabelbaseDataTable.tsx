import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import type { TableModel } from "./tabelbase.types";
import styles from "./TabelbaseDataTable.module.css";

/** Tabel native dengan baris kosong dan seleksi keyboard yang sama. */
export function TabelbaseDataTable({ model, isTop = false }: { model: TableModel; isTop?: boolean }) {
  const minimumRows = isTop ? 6 : 4;
  const pilihDenganKeyboard = (
    event: ReactKeyboardEvent<HTMLTableRowElement>,
    onSelect: () => void,
  ) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    }
  };

  return (
    <div className={`${styles.tableBox} ${isTop ? styles.tableBoxTop : styles.tableBoxBottom}`}>
      <div className={styles.tableScrollX}>
        <table className={styles.dvrTable}>
          <thead>
            <tr>
              {model.columns.map((label, index) => (
                <th key={`${label}-${index}`} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.max(minimumRows, model.rows.length) }, (_, rowIndex) => {
              const row = model.rows[rowIndex];
              if (!row) {
                return (
                  <tr key={`empty-${rowIndex}`} aria-hidden="true">
                    {model.columns.map((_, cellIndex) => (
                      <td key={cellIndex} />
                    ))}
                  </tr>
                );
              }
              return (
                <tr
                  key={row.id}
                  className={row.selected ? styles.selectedRow : undefined}
                  tabIndex={0}
                  aria-selected={row.selected}
                  onClick={row.onSelect}
                  onKeyDown={(event) => pilihDenganKeyboard(event, row.onSelect)}
                >
                  {row.cells.map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
