import type { FormEvent, RefObject } from "react";
import buttonStyles from "./PembukuanButtons.module.css";
import styles from "./AbsensiModal.module.css";

interface AbsensiModalProps {
  modalTerbuka: boolean;
  namaMekanik: string;
  labelTanggalPanjang: string;
  inputNamaRef: RefObject<HTMLInputElement>;
  onNamaChange: (nama: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/** Dialog pencatatan absensi mekanik untuk hari ini. */
export function AbsensiModal({
  modalTerbuka,
  namaMekanik,
  labelTanggalPanjang,
  inputNamaRef,
  onNamaChange,
  onClose,
  onSubmit,
}: AbsensiModalProps) {
  if (!modalTerbuka) return null;

  return (
    <div
      className={`${styles.modalOverlay} ${styles.modalOverlayActive}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-labelledby="absensi-mekanik-title"
        onSubmit={onSubmit}
      >
        <div className={styles.modalHeader} id="absensi-mekanik-title">
          Absensi Mekanik
        </div>
        <div className={styles.modalSub}>
          Catat kehadiran mekanik untuk hari ini.
        </div>
        <div className={styles.formGroup}>
          <label htmlFor="namaMekanik">Nama Mekanik</label>
          <input
            ref={inputNamaRef}
            id="namaMekanik"
            type="text"
            value={namaMekanik}
            onChange={(event) => onNamaChange(event.target.value)}
            placeholder="Masukkan nama mekanik"
            required
          />
        </div>
        <div className={styles.formGroup}>
          <label htmlFor="tanggalAbsensi">Tanggal</label>
          <input
            id="tanggalAbsensi"
            type="text"
            value={labelTanggalPanjang}
            readOnly
          />
        </div>
        <div className={styles.modalActions}>
          <button
            type="button"
            className={buttonStyles.btnCancel}
            onClick={onClose}
          >
            Batal
          </button>
          <button type="submit" className={buttonStyles.btnAdd}>
            Simpan
          </button>
        </div>
      </form>
    </div>
  );
}
