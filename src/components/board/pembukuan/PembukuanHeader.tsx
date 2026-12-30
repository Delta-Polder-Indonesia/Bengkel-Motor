import styles from "./PembukuanHeader.module.css";

interface PembukuanHeaderProps {
  labelTanggalPanjang: string;
}

export function PembukuanHeader({ labelTanggalPanjang }: PembukuanHeaderProps) {
  return (
    <header className={styles.pageHeader}>
      <div className={styles.pageHeaderRow}>
        <h1 className={styles.pageTitle}>Daftar Nama Mekanik dan Absensi</h1>
        <div className={styles.pageDate}>{labelTanggalPanjang}</div>
      </div>
      <div className={styles.pageHeaderLine} aria-hidden="true" />
    </header>
  );
}
