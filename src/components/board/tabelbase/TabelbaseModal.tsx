import type { FormEvent, ReactNode, RefObject } from "react";
import {
  kategoriPartForm,
  spesialisasiMekanikForm,
  type Mekanik,
  type Part,
  type ServiceItem,
} from "../../../data";
import { Tooltip } from "../../tooltip";
import buttonStyles from "./TabelbaseButtons.module.css";
import formStyles from "./TabelbaseForms.module.css";
import styles from "./TabelbaseModal.module.css";
import type { ModalState } from "./tabelbase.types";
import { buatIdBerikutnya } from "./tabelbase.utils";

interface FormRowProps {
  label: string;
  htmlFor: string;
  children: ReactNode;
}

function FormRow({ label, htmlFor, children }: FormRowProps) {
  return (
    <div className={formStyles.formRow}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}

interface TabelbaseModalProps {
  modal: ModalState;
  firstInputRef: RefObject<HTMLInputElement>;
  mechanicsMaster: Mekanik[];
  partsMaster: Part[];
  serviceQueue: ServiceItem[];
  query: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/** Modal seluruh formulir Tabelbase existing. */
export function TabelbaseModal({
  modal,
  firstInputRef,
  mechanicsMaster,
  partsMaster,
  serviceQueue,
  query,
  onClose,
  onSubmit,
}: TabelbaseModalProps) {
  const modalTitle = (() => {
    switch (modal.type) {
      case "mechanic-add":
        return "Pendaftaran Mekanik Baru";
      case "mechanic-edit":
        return `Ubah Data Mekanik (${modal.id})`;
      case "part-add":
        return "Tambah Master Stok Barang Baru";
      case "part-stock":
        return `Tambah Stok: ${partsMaster.find((item) => item.code === modal.code)?.name ?? modal.code}`;
      case "service-add":
        return "Input Antrian Servis Motor";
      case "search":
        return "Pencarian Cepat Data Bengkel";
    }
  })();

  const renderModalFields = (): ReactNode => {
    switch (modal.type) {
      case "mechanic-add":
        return (
          <>
            <FormRow label="ID Mekanik" htmlFor="inpMechId">
              <input ref={firstInputRef} id="inpMechId" name="id" className={formStyles.dvrInput} defaultValue={buatIdBerikutnya("MK-", mechanicsMaster.map((item) => item.id))} />
            </FormRow>
            <FormRow label="Nama Lengkap Mekanik" htmlFor="inpMechName">
              <input id="inpMechName" name="name" className={formStyles.dvrInput} placeholder="Contoh: Hendra Wijaya" required />
            </FormRow>
            <FormRow label="Spesialisasi" htmlFor="inpMechSpec">
              <select id="inpMechSpec" name="specialty" className={formStyles.dvrSelect} defaultValue="Mesin & Bore Up">
                {spesialisasiMekanikForm.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </FormRow>
            <FormRow label="Nomor HP / WhatsApp" htmlFor="inpMechPhone">
              <input id="inpMechPhone" name="phone" className={formStyles.dvrInput} placeholder="0812-xxxx-xxxx" />
            </FormRow>
            <FormRow label="Shift Kerja" htmlFor="inpMechShift">
              <select id="inpMechShift" name="shift" className={formStyles.dvrSelect} defaultValue="Pagi">
                <option value="Pagi">Pagi (08:00 - 16:00)</option>
                <option value="Siang">Siang (12:00 - 20:00)</option>
              </select>
            </FormRow>
          </>
        );
      case "mechanic-edit": {
        const item = mechanicsMaster.find((mechanic) => mechanic.id === modal.id);
        if (!item) return null;
        return (
          <>
            <FormRow label="Nama Lengkap Mekanik" htmlFor="editMechName">
              <input ref={firstInputRef} id="editMechName" name="name" className={formStyles.dvrInput} defaultValue={item.name} required />
            </FormRow>
            <FormRow label="Spesialisasi" htmlFor="editMechSpec">
              <input id="editMechSpec" name="specialty" className={formStyles.dvrInput} defaultValue={item.specialty} />
            </FormRow>
            <FormRow label="No. HP" htmlFor="editMechPhone">
              <input id="editMechPhone" name="phone" className={formStyles.dvrInput} defaultValue={item.phone} />
            </FormRow>
          </>
        );
      }
      case "part-add":
        return (
          <>
            <FormRow label="Kode Sparepart" htmlFor="inpPartCode">
              <input ref={firstInputRef} id="inpPartCode" name="code" className={formStyles.dvrInput} defaultValue={buatIdBerikutnya("SP-", partsMaster.map((item) => item.code), 3)} />
            </FormRow>
            <FormRow label="Nama Sparepart / Oli" htmlFor="inpPartName">
              <input id="inpPartName" name="name" className={formStyles.dvrInput} placeholder="Contoh: Kampas Ganda NMAX" required />
            </FormRow>
            <FormRow label="Kategori" htmlFor="inpPartCat">
              <select id="inpPartCat" name="category" className={formStyles.dvrSelect} defaultValue="Oli & Pelumas">
                {kategoriPartForm.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </FormRow>
            <FormRow label="Stok Awal (pcs)" htmlFor="inpPartStock">
              <input id="inpPartStock" name="stock" type="number" className={formStyles.dvrInput} defaultValue="10" min="1" />
            </FormRow>
            <FormRow label="Harga Jual" htmlFor="inpPartPrice">
              <input id="inpPartPrice" name="price" className={formStyles.dvrInput} placeholder="Rp 75.000" />
            </FormRow>
            <FormRow label="Lokasi Rak" htmlFor="inpPartRak">
              <input id="inpPartRak" name="rak" className={formStyles.dvrInput} defaultValue="B-01" />
            </FormRow>
          </>
        );
      case "part-stock": {
        const part = partsMaster.find((item) => item.code === modal.code);
        if (!part) return null;
        return (
          <>
            <div className={formStyles.formRow}>
              <label>Stok Saat Ini: <b>{part.stock} pcs</b></label>
            </div>
            <FormRow label="Jumlah Barang Masuk (pcs)" htmlFor="inpQtyAdd">
              <input ref={firstInputRef} id="inpQtyAdd" name="qty" type="number" className={formStyles.dvrInput} defaultValue="10" min="1" />
            </FormRow>
            <FormRow label="Supplier / Keterangan" htmlFor="inpSupplier">
              <input id="inpSupplier" name="supplier" className={formStyles.dvrInput} defaultValue="Supplier Utama" />
            </FormRow>
          </>
        );
      }
      case "service-add":
        return (
          <>
            <FormRow label="No. Antrian" htmlFor="inpSrvNo">
              <input ref={firstInputRef} id="inpSrvNo" name="antrian" className={formStyles.dvrInput} defaultValue={buatIdBerikutnya("A-", serviceQueue.map((item) => item.antrian), 3)} />
            </FormRow>
            <FormRow label="Nomor Polisi (Plat)" htmlFor="inpSrvPol">
              <input id="inpSrvPol" name="nopol" className={formStyles.dvrInput} placeholder="BK 1234 XX" />
            </FormRow>
            <FormRow label="Tipe Motor" htmlFor="inpSrvMotor">
              <input id="inpSrvMotor" name="motor" className={formStyles.dvrInput} placeholder="Honda PCX 160" />
            </FormRow>
            <FormRow label="Keluhan / Jenis Servis" htmlFor="inpSrvKeluhan">
              <input id="inpSrvKeluhan" name="keluhan" className={formStyles.dvrInput} placeholder="Ganti Oli & Cek Injeksi" />
            </FormRow>
            <FormRow label="Pilih Mekanik" htmlFor="inpSrvMech">
              <select id="inpSrvMech" name="mekanik" className={formStyles.dvrSelect}>
                {mechanicsMaster.map((item) => (
                  <option key={item.id} value={item.name}>{item.name} ({item.specialty})</option>
                ))}
              </select>
            </FormRow>
          </>
        );
      case "search":
        return (
          <FormRow label="Masukkan Kata Kunci (Nama Mekanik / Nama Barang / Kode)" htmlFor="searchQueryInput">
            <input ref={firstInputRef} id="searchQueryInput" name="query" className={formStyles.dvrInput} placeholder="Ketik kata kunci..." defaultValue={query} />
          </FormRow>
        );
    }
  };

  return (
    <div
      className={`${styles.modalOverlay} ${styles.modalOverlayOpen}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.modalBox} role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div className={styles.modalHeader}>
          <span id="modalTitle">{modalTitle}</span>
          <Tooltip label="Tutup dialog" side="bottom" align="end">
            <button type="button" className={styles.modalClose} aria-label="Tutup dialog" onClick={onClose}>
              ✕
            </button>
          </Tooltip>
        </div>
        <form className={styles.modalForm} onSubmit={onSubmit}>
          <div className={styles.modalBody}>{renderModalFields()}</div>
          <div className={styles.modalFooter}>
            <button type="submit" className={buttonStyles.dvrBtn}>Simpan</button>
            <button type="button" className={buttonStyles.dvrBtn} onClick={onClose}>Batal</button>
          </div>
        </form>
      </div>
    </div>
  );
}
