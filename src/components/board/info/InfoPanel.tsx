import styles from "./InfoPanel.module.css";

interface InfoPanelProps {
  judul: string;
  keterangan: string;
}

/**
 * Panel informasi untuk menu yang belum punya data nyata, misalnya Pesan dan
 * Pengaturan. Panel ini sengaja tidak menampilkan tabel contoh supaya tidak
 * terlihat seperti data bengkel sungguhan.
 */
export function InfoPanel({ judul, keterangan }: InfoPanelProps) {
  return (
    <div className={styles.layar} aria-label={`Panel ${judul}`}>
      <h2 className={styles.judul}>{judul}</h2>
      <p className={styles.keterangan}>{keterangan}</p>
    </div>
  );
}
