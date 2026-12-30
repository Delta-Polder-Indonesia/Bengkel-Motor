import { clockString } from "./arsip.utils";
import styles from "./ArsipTopBar.module.css";

interface ArsipTopBarProps {
  clock: Date;
}

/** Bilah identitas dan jam arsip. */
export function ArsipTopBar({ clock }: ArsipTopBarProps) {
  return (
    <div className={styles.topBar}>
      <div className={styles.brand}>
        <span className={styles.brandBadge}>VITEK-BMS</span>
        <span>BENGKEL MOTOR ARSIP &amp; PENJUALAN — TRANSCENDENT VIEW</span>
      </div>
      <time className={styles.clock}>{clockString(clock)}</time>
    </div>
  );
}
