import styles from "./WorkshopPanel.module.css";

export function WorkshopPanel() {
  return (
    <main className={styles.panelLayout} aria-label="Area panel Beranda">
      <section className={styles.collectionPanel} aria-label="Panel kiri" />
      <section className={styles.contentPanel} aria-label="Panel utama" />
    </main>
  );
}
