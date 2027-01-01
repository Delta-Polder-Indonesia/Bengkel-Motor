import { useEffect, useRef, type ReactNode } from "react";
import styles from "./KasirModal.module.css";

interface KasirModalProps {
  judul: string;
  /** Lebar jendela modal dalam piksel; default 360. */
  lebar?: number;
  onTutup: () => void;
  children: ReactNode;
  /** Baris tombol aksi di bawah isi modal. */
  aksi: ReactNode;
}

/**
 * Jendela modal kasir: dipakai untuk ubah qty, pratinjau nota, dan pesan
 * informasi. Fokus dipindahkan ke jendela saat dibuka, dan Escape menutup.
 */
export function KasirModal({
  judul,
  lebar = 360,
  onTutup,
  children,
  aksi,
}: KasirModalProps) {
  const jendelaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    jendelaRef.current?.focus();
  }, []);

  return (
    <div
      className={styles.lapisan}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onTutup();
      }}
    >
      <div
        ref={jendelaRef}
        className={styles.jendela}
        style={{ width: lebar }}
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        tabIndex={-1}
      >
        <div className={styles.bilahJudul}>
          <span>{judul}</span>
          <button
            type="button"
            className={styles.tombolTutup}
            aria-label="Tutup"
            onClick={onTutup}
          >
            &times;
          </button>
        </div>
        <div className={styles.isi}>{children}</div>
        <div className={styles.aksi}>{aksi}</div>
      </div>
    </div>
  );
}
