import {
  formatRupiah,
  kolomJadwal,
  type JadwalPembukuan,
} from "../../../data";
import { DatabaseIcon } from "../../icons";
import styles from "./PembukuanTable.module.css";

interface PembukuanTableProps {
  namaTerpilih: string | null;
  pekerjaanTerpilih: JadwalPembukuan[];
}

/** Tabel jadwal 10 kolom dan keadaan kosong per mekanik. */
export function PembukuanTable({ namaTerpilih, pekerjaanTerpilih }: PembukuanTableProps) {
  return (
    <section
      className={styles.mainPanel}
      aria-label={
        namaTerpilih
          ? `Daftar pekerjaan ${namaTerpilih}`
          : "Pilih mekanik untuk melihat pekerjaan"
      }
    >
      <div className={styles.tableViewport}>
        <table className={styles.jadwalTable}>
          <caption className={styles.tableCaption}>
            {namaTerpilih
              ? `Daftar pekerjaan ${namaTerpilih}`
              : "Pilih nama mekanik untuk melihat pekerjaan"}
          </caption>
          <colgroup>
            {kolomJadwal.map((kolom) => (
              <col key={kolom.label} style={{ width: kolom.lebar }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {kolomJadwal.map((kolom) => (
                <th key={kolom.label} scope="col">
                  {kolom.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!namaTerpilih ? (
              <tr>
                <td className={styles.emptyCell} colSpan={kolomJadwal.length}>
                  <DatabaseIcon className={styles.dbIcon} aria-hidden="true" />
                  <div className={styles.emptyTitle}>Pilih Nama Mekanik</div>
                  <div className={styles.emptyDesc}>
                    Pilih nama di panel kiri untuk melihat pekerjaan.
                  </div>
                </td>
              </tr>
            ) : pekerjaanTerpilih.length === 0 ? (
              <tr>
                <td className={styles.emptyCell} colSpan={kolomJadwal.length}>
                  <DatabaseIcon className={styles.dbIcon} aria-hidden="true" />
                  <div className={styles.emptyTitle}>Belum Ada Pekerjaan</div>
                  <div className={styles.emptyDesc}>
                    {namaTerpilih} belum memiliki pekerjaan.
                  </div>
                </td>
              </tr>
            ) : (
              pekerjaanTerpilih.map((jadwal, indeks) => (
                <tr key={jadwal.id}>
                  <td>{indeks + 1}</td>
                  <td>{jadwal.tanggal}</td>
                  <td>{jadwal.jamMasuk}</td>
                  <td>{jadwal.jamSelesai}</td>
                  <td>{jadwal.namaMekanik}</td>
                  <td>{jadwal.noPolisi}</td>
                  <td>{jadwal.pekerjaan}</td>
                  <td>{jadwal.sparepart}</td>
                  <td>{formatRupiah(jadwal.biayaJasa)}</td>
                  <td>{jadwal.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
