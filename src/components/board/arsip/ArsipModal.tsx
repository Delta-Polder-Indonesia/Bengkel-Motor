import type { FormEvent, RefObject } from "react";
import { Tooltip } from "../../tooltip";
import { CATEGORIES } from "./arsip.utils";
import buttonStyles from "./ArsipButton.module.css";
import styles from "./ArsipModal.module.css";

interface ArsipModalProps {
  modalOpen: boolean;
  formDate: string;
  firstInputRef: RefObject<HTMLInputElement>;
  onClose: () => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
}

/** Dialog input nota baru; data tetap diproses oleh state panel utama. */
export function ArsipModal({
  modalOpen,
  formDate,
  firstInputRef,
  onClose,
  onSave,
}: ArsipModalProps) {
  if (!modalOpen) return null;

  return (
    <div
      className={styles.modalOverlay}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.modalBox} role="dialog" aria-modal="true" aria-labelledby="archiveModalTitle">
        <div className={styles.modalHeader}>
          <span id="archiveModalTitle">Input Arsip Penjualan Baru</span>
          <Tooltip label="Tutup dialog" side="bottom" align="end">
            <button type="button" className={styles.modalClose} aria-label="Tutup dialog" onClick={onClose}>✖</button>
          </Tooltip>
        </div>
        <form onSubmit={onSave}>
          <div className={styles.modalBody}>
            <label className={styles.formGroup}>
              <span>Tanggal Transaksi</span>
              <input ref={firstInputRef} type="date" name="date" defaultValue={formDate} required />
            </label>
            <label className={styles.formGroup}>
              <span>No. Polisi &amp; Tipe Motor</span>
              <input type="text" name="motor" placeholder="Contoh: BK 4521 ABC - Honda Vario 160" required />
            </label>
            <label className={styles.formGroup}>
              <span>Kategori</span>
              <select name="category" defaultValue="Servis">
                {CATEGORIES.slice(1).map((item) => <option key={item.value} value={item.value}>{item.value}</option>)}
              </select>
            </label>
            <label className={styles.formGroup}>
              <span>Nama Item / Jasa</span>
              <input type="text" name="item" placeholder="Contoh: Paket Tune Up + Ganti Oli MPX2" required />
            </label>
            <div className={styles.formPair}>
              <label className={styles.formGroup}>
                <span>Qty</span>
                <input type="number" name="qty" defaultValue="1" min="1" />
              </label>
              <label className={styles.formGroup}>
                <span>Total Harga (Rp)</span>
                <input type="number" name="total" placeholder="150000" step="1000" min="0" required />
              </label>
            </div>
            <label className={styles.formGroup}>
              <span>Nama Mekanik</span>
              <input type="text" name="mechanic" defaultValue="Andi Pratama" />
            </label>
          </div>
          <div className={styles.modalFooter}>
            <button type="button" className={buttonStyles.toolButton} onClick={onClose}>Batal</button>
            <button type="submit" className={`${buttonStyles.toolButton} ${buttonStyles.primaryButton}`}>Simpan ke Arsip</button>
          </div>
        </form>
      </div>
    </div>
  );
}
