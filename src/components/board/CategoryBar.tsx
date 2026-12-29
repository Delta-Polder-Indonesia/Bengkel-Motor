// Style komponen ini terkurung di modulnya sendiri (bukan CSS global).
import styles from "./CategoryBar.module.css";

/**
 * CategoryBar — bar kategori / tab di bawah header.
 * Isinya disalin persis dari HTML asli: satu tab aktif "Semua".
 * Kategori baru nantinya cukup ditambahkan sebagai tombol di sini.
 */
export function CategoryBar() {
  return (
    <nav className={styles.categoryBar} aria-label="Kategori">
      <button type="button" className={`${styles.categoryTab} ${styles.active}`}>
        Semua
      </button>
    </nav>
  );
}
