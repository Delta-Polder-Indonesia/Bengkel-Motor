import {
  formatRupiah,
  formatTanggalServis,
  jamDariIso,
  lamaMenginapHari,
  type AntrianServis,
} from "../../../data";
import styles from "./NotifikasiPanel.module.css";

interface NotifikasiPanelProps {
  /** Motor yang masih berada di toko, sudah disaring oleh App. */
  motor: AntrianServis[];
  /** Membuka tab Servis pada nav Tambah produk. */
  onBukaServis: () => void;
  /** Menyatakan satu motor selesai dan keluar toko. */
  onSelesaikan: (item: AntrianServis) => void;
}

/**
 * Panel Notifikasi: daftar nama motor yang masih dalam pekerjaan di toko.
 * Satu baris hilang dari daftar hanya setelah motor dinyatakan selesai dan
 * keluar, sehingga lencana pada ikon lonceng ikut berkurang.
 *
 * Panel ini hanya membaca data Servis; tidak ada stok, nota, maupun kas yang
 * ditulis di sini.
 */
export function NotifikasiPanel({
  motor,
  onBukaServis,
  onSelesaikan,
}: NotifikasiPanelProps) {
  const totalJasa = motor.reduce((jumlah, item) => jumlah + item.estimasi, 0);

  return (
    <div className={styles.layar} aria-label="Panel Notifikasi">
      <div className={styles.kepala}>
        <h2 className={styles.judul}>Motor di Toko</h2>
        <span className={styles.ringkasan}>
          {motor.length === 0
            ? "Tidak ada motor yang menginap"
            : `${motor.length} motor masih dikerjakan - jasa menunggu ${formatRupiah(totalJasa)}`}
        </span>
      </div>

      <div className={styles.aksiAtas}>
        <button type="button" className={styles.tombol} onClick={onBukaServis}>
          Buka Tab Servis
        </button>
      </div>

      {motor.length === 0 ? (
        <div className={styles.kosong}>
          Belum ada motor yang menginap. Catat motor masuk di tab Servis pada
          menu Tambah produk, lalu namanya muncul di sini sampai motor
          dinyatakan selesai dan keluar toko.
        </div>
      ) : (
        <div className={styles.bungkusTabel}>
          <table className={styles.tabel}>
            <thead>
              <tr>
                <th scope="col">No</th>
                <th scope="col">Kode</th>
                <th scope="col">Masuk</th>
                <th scope="col">No. Polisi</th>
                <th scope="col">Tipe Motor</th>
                <th scope="col">Pekerjaan</th>
                <th scope="col">Mekanik</th>
                <th scope="col">Status</th>
                <th scope="col">Menginap</th>
                <th scope="col">Jasa</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {motor.map((item, indeks) => {
                const malam = lamaMenginapHari(item.dibuatPada);
                return (
                  <tr key={item.id}>
                    <td>{indeks + 1}</td>
                    <td className={styles.kode}>{item.id}</td>
                    <td>
                      {`${formatTanggalServis(item.dibuatPada)} ${jamDariIso(item.dibuatPada)}`}
                    </td>
                    <td>{item.nopol}</td>
                    <td>{item.motor || "-"}</td>
                    <td>{item.keluhan || "-"}</td>
                    <td>{item.mekanik || "-"}</td>
                    <td>{item.status}</td>
                    <td>{`${malam} hari`}</td>
                    <td>{formatRupiah(item.estimasi)}</td>
                    <td>
                      <button
                        type="button"
                        className={styles.tombolUtama}
                        aria-label={`Selesaikan motor ${item.nopol}`}
                        onClick={() => onSelesaikan(item)}
                      >
                        Selesai &amp; Keluar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className={styles.catatan}>
        Notifikasi menampilkan motor yang belum keluar dari toko, bukan
        peringatan stok. Jasa servis menginap menjadi hak mekanik dan direkap
        di tab Servis bagian JASA MENGINAP.
      </p>
    </div>
  );
}
