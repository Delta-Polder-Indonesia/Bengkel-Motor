import { useMemo, useState } from "react";
import {
  formatTanggal,
  jamLokal,
  notaPadaTanggal,
  ringkasanHarian,
  tanggalHariIni,
  tanggalNota,
  type NotaKasir,
} from "../../../data";
import { formatNominal } from "./kasir.utils";
import styles from "./KasirRiwayatNota.module.css";

/** Cara membuka satu nota: pratinjau saja atau cetak ulang. */
export type ModeBukaNota = "lihat" | "cetak";

interface KasirRiwayatNotaProps {
  /** Seluruh nota lunas yang tersimpan di browser ini. */
  nota: NotaKasir[];
  /** Dipanggil saat pengguna menekan Lihat atau Cetak Ulang. */
  onBukaNota: (nota: NotaKasir, mode: ModeBukaNota) => void;
}

/**
 * Isi jendela "Riwayat Nota Harian": filter tanggal sederhana, ringkasan
 * hari itu, dan daftar nota dengan tombol Lihat serta Cetak Ulang.
 *
 * Komponen ini hanya membaca catatan tersimpan; semua tombolnya
 * mengembalikan nota ke KasirPanel untuk ditampilkan sebagai struk, jadi
 * tidak ada stok yang berubah dan tidak ada catatan baru yang dibuat.
 */
export function KasirRiwayatNota({ nota, onBukaNota }: KasirRiwayatNotaProps) {
  const hariIni = tanggalHariIni();
  const daftarTanggal = useMemo(() => tanggalNota(nota), [nota]);
  const [tanggal, setTanggal] = useState(() => daftarTanggal[0] ?? hariIni);
  const baris = useMemo(() => notaPadaTanggal(nota, tanggal), [nota, tanggal]);
  const ringkasan = useMemo(() => ringkasanHarian(baris), [baris]);

  return (
    <div className={styles.panel}>
      <div className={styles.bilahFilter}>
        <label className={styles.label} htmlFor="kasir-riwayat-tanggal">
          Tanggal Nota
        </label>
        <input
          id="kasir-riwayat-tanggal"
          type="date"
          className={styles.inputTanggal}
          value={tanggal}
          onChange={(event) => setTanggal(event.target.value)}
        />
        <button
          type="button"
          className={styles.tombolKecil}
          onClick={() => setTanggal(hariIni)}
        >
          HARI INI
        </button>
        {daftarTanggal.length > 0 ? (
          <button
            type="button"
            className={styles.tombolKecil}
            onClick={() => setTanggal(daftarTanggal[0])}
          >
            NOTA TERAKHIR
          </button>
        ) : null}
        <span className={styles.ringkasan}>
          {`${ringkasan.jumlahNota} nota - ${ringkasan.totalItem} pcs - Rp ${formatNominal(ringkasan.total)}`}
        </span>
      </div>

      <div className={styles.bungkusTabel}>
        <table className={styles.tabel}>
          <colgroup>
            <col style={{ width: "38px" }} />
            <col style={{ width: "150px" }} />
            <col style={{ width: "64px" }} />
            <col style={{ width: "76px" }} />
            <col style={{ width: "56px" }} />
            <col style={{ width: "104px" }} />
            <col style={{ width: "150px" }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className={styles.tengah}>
                No
              </th>
              <th scope="col">Nomor Nota</th>
              <th scope="col" className={styles.tengah}>
                Jam
              </th>
              <th scope="col" className={styles.kanan}>
                Total
              </th>
              <th scope="col" className={styles.tengah}>
                Item
              </th>
              <th scope="col">Mekanik</th>
              <th scope="col" className={styles.tengah}>
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {baris.length === 0 ? (
              <tr className={styles.barisKosong}>
                <td colSpan={7}>
                  {nota.length === 0
                    ? "Belum ada nota tersimpan. Nota muncul di sini setelah transaksi lunas."
                    : `Belum ada nota lunas pada ${formatTanggal(tanggal) || "tanggal ini"}.`}
                </td>
              </tr>
            ) : (
              baris.map((item, indeks) => (
                <tr key={item.nomor}>
                  <td className={styles.tengah}>{indeks + 1}</td>
                  <td className={styles.nomor}>{item.nomor}</td>
                  <td className={styles.tengah}>{jamLokal(item.waktu)}</td>
                  <td className={styles.kanan}>
                    {formatNominal(item.total)}
                  </td>
                  <td className={styles.tengah}>
                    {item.items.reduce((jumlah, barang) => jumlah + barang.qty, 0)}
                  </td>
                  <td className={styles.mekanik}>{item.mekanik}</td>
                  <td className={styles.selAksi}>
                    <button
                      type="button"
                      className={styles.tombolAksi}
                      onClick={() => onBukaNota(item, "lihat")}
                    >
                      Lihat
                    </button>
                    <button
                      type="button"
                      className={`${styles.tombolAksi} ${styles.tombolCetak}`}
                      onClick={() => onBukaNota(item, "cetak")}
                    >
                      Cetak Ulang
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
