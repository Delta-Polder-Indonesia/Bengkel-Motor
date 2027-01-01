import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  SHIFT_KERJA,
  STATUS_KEHADIRAN,
  type ShiftKerja,
  type StatusKehadiran,
} from "../../../data";
import buttonStyles from "./PembukuanButtons.module.css";
import styles from "./AbsensiModal.module.css";

interface PilihanMekanik {
  id: string;
  nama: string;
}

interface AbsensiModalProps {
  modalTerbuka: boolean;
  labelTanggalPanjang: string;
  /** Mekanik aktif yang bisa dicatat kehadirannya hari ini. */
  pilihanMekanik: PilihanMekanik[];
  onClose: () => void;
  /** Menulis absensi ke simpanan mekanik yang sama dengan tab Mekanik. */
  onSubmit: (
    mekanikId: string,
    shift: ShiftKerja,
    status: StatusKehadiran,
  ) => void;
}

/**
 * Dialog absensi mekanik untuk hari ini. Pilihannya memakai kode mekanik dari
 * master, bukan nama bebas, supaya absensi Pembukuan dan filter dropdown
 * Kasir membaca kunci yang sama.
 */
export function AbsensiModal({
  modalTerbuka,
  labelTanggalPanjang,
  pilihanMekanik,
  onClose,
  onSubmit,
}: AbsensiModalProps) {
  const [mekanikId, setMekanikId] = useState(pilihanMekanik[0]?.id ?? "");
  const [shift, setShift] = useState<ShiftKerja>(SHIFT_KERJA[0]);
  const [status, setStatus] = useState<StatusKehadiran>(STATUS_KEHADIRAN[0]);
  const pilihanRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (!modalTerbuka) return;
    setMekanikId((lama) =>
      pilihanMekanik.some((item) => item.id === lama)
        ? lama
        : (pilihanMekanik[0]?.id ?? ""),
    );
    pilihanRef.current?.focus();
  }, [modalTerbuka, pilihanMekanik]);

  if (!modalTerbuka) return null;

  const kosong = pilihanMekanik.length === 0;

  const simpan = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!mekanikId) return;
    onSubmit(mekanikId, shift, status);
  };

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
        onSubmit={simpan}
      >
        <div className={styles.modalHeader} id="absensi-mekanik-title">
          Absensi Mekanik
        </div>
        <div className={styles.modalSub}>Catat kehadiran mekanik.</div>
        <div className={styles.formGroup}>
          <label htmlFor="mekanikAbsensi">Nama Mekanik</label>
          <select
            ref={pilihanRef}
            id="mekanikAbsensi"
            value={mekanikId}
            onChange={(event) => setMekanikId(event.target.value)}
            required
            disabled={kosong}
          >
            {kosong ? (
              <option value="">Belum ada mekanik aktif</option>
            ) : (
              pilihanMekanik.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nama}
                </option>
              ))
            )}
          </select>
        </div>
        <div className={styles.formGroup}>
          <label htmlFor="shiftAbsensi">Shift</label>
          <select
            id="shiftAbsensi"
            value={shift}
            onChange={(event) => setShift(event.target.value as ShiftKerja)}
          >
            {SHIFT_KERJA.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.formGroup}>
          <label htmlFor="statusAbsensi">Status Kehadiran</label>
          <select
            id="statusAbsensi"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as StatusKehadiran)
            }
          >
            {STATUS_KEHADIRAN.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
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
          <button
            type="submit"
            className={buttonStyles.btnAdd}
            disabled={kosong}
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  );
}
