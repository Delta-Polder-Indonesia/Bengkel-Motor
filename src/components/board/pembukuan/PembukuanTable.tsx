import {
  formatRupiah,
  KOLOM_SERVIS_MEKANIK,
  type TabelServisMekanik,
} from "../../../data";
import { DatabaseIcon } from "../../icons";
import styles from "./PembukuanTable.module.css";

interface PembukuanTableProps {
  /**
   * Tabel milik mekanik yang sedang dipilih di panel kiri. Satu panel hanya
   * berisi satu tabel; tabel mekanik lain tidak pernah ikut tampil.
   */
  tabel: TabelServisMekanik | null;
}

/**
 * Panel tabel servis milik satu mekanik. Header tetap: No., Tanggal, Jam
 * Selesai, Sparepart Terpakai, Biaya Jasa, ditutup baris "Jumlah total"
 * berisi penjumlahan Biaya Jasa mekanik itu pada tanggal yang sedang dibuka.
 * Bila belum ada mekanik yang dipilih (belum ada absensi), panel hanya
 * menampilkan label singkat.
 */
export function PembukuanTable({ tabel }: PembukuanTableProps) {
  if (!tabel) {
    return (
      <section
        className={styles.emptyPanel}
        aria-label="Belum ada tabel servis"
      >
        <DatabaseIcon className={styles.dbIcon} aria-hidden="true" />
        <div className={styles.emptyTitle}>Belum Ada Mekanik</div>
      </section>
    );
  }

  return (
    <div className={styles.daftarTabel} aria-label="Panel tabel servis mekanik">
      <section
        className={styles.kartu}
        aria-label={`Tabel servis ${tabel.namaMekanik}`}
      >
        <div className={styles.kepalaKartu}>
          <h2 className={styles.judul}>{tabel.namaMekanik}</h2>
          <span className={styles.kode}>{tabel.mekanikId || "Tanpa kode"}</span>
          <span className={styles.pil}>{tabel.baris.length} servis hari ini</span>
          {tabel.baris.some((baris) => baris.demo) ? (
            <span className={styles.pil}>Demo</span>
          ) : null}
        </div>

        <div className={styles.viewport}>
          <table className={styles.tabelServis}>
            <caption className={styles.tableCaption}>
              {`Tabel servis ${tabel.namaMekanik}`}
            </caption>
            <colgroup>
              {KOLOM_SERVIS_MEKANIK.map((kolom) => (
                <col key={kolom.label} style={{ width: kolom.lebar }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {KOLOM_SERVIS_MEKANIK.map((kolom) => (
                  <th key={kolom.label} scope="col">
                    {kolom.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tabel.baris.length === 0 ? (
                <tr>
                  <td
                    className={styles.kosong}
                    colSpan={KOLOM_SERVIS_MEKANIK.length}
                  >
                    Belum ada servis.
                  </td>
                </tr>
              ) : (
                tabel.baris.map((baris, indeks) => (
                  <tr key={baris.id}>
                    <td className={styles.nomor}>{indeks + 1}</td>
                    <td>{baris.tanggal}</td>
                    <td>{baris.jamSelesai}</td>
                    <td className={styles.sparepart}>{baris.sparepart}</td>
                    <td className={styles.kanan}>
                      {formatRupiah(baris.biayaJasa)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={KOLOM_SERVIS_MEKANIK.length - 1}>
                  <strong>Jumlah total</strong>
                </td>
                <td className={styles.kanan}>
                  <strong>{formatRupiah(tabel.totalBiayaJasa)}</strong>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
