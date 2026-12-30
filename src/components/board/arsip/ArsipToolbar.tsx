import styles from "./ArsipToolbar.module.css";

interface ArsipToolbarProps {
  year: number;
  years: number[];
  onYearChange: (year: number) => void;
}

/** Pilihan tahun untuk grafik. */
export function ArsipToolbar({
  year,
  years,
  onYearChange,
}: ArsipToolbarProps) {
  return (
    <div className={styles.middleToolbar}>
      <div className={styles.toolbarGroup}>
        <div className={styles.yearSelector}>
          <select value={year} onChange={(event) => onYearChange(Number(event.target.value))} aria-label="Tahun grafik" title="Tahun grafik">
            {years.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
