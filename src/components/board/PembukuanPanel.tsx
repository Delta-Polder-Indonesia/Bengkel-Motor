import { useEffect, useRef, useState, type FormEvent } from "react";
// Ikon dan data hanya diambil lewat pintu masing-masing kelompok.
import { DatabaseIcon, SearchIcon } from "../icons";
import {
  absensiMekanikAwal,
  formatRupiah,
  formatTanggal,
  filterPekerjaanMekanik,
  formatTanggalPanjang,
  jadwalPembukuan,
  kolomJadwal,
  tanggalHariIni,
  type AbsensiMekanik,
} from "../../data";
import styles from "./PembukuanPanel.module.css";

/**
 * PembukuanPanel — template jadwal, absensi, dan biaya pekerjaan mekanik.
 * Dialog absensi mencatat kehadiran dengan tanggal hari ini. Daftar nama
 * harian ditampilkan di panel kiri; memilih nama memfilter pekerjaan per
 * mekanik di panel kanan. Data contoh disediakan hanya untuk pratinjau desain.
 */
export function PembukuanPanel() {
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [namaMekanik, setNamaMekanik] = useState("");
  const [absensi, setAbsensi] = useState<AbsensiMekanik[]>(() => [
    ...absensiMekanikAwal,
  ]);
  const [namaTerpilih, setNamaTerpilih] = useState<string | null>(
    () => absensiMekanikAwal[0]?.namaMekanik ?? null,
  );
  const inputNamaRef = useRef<HTMLInputElement>(null);
  const hariIni = tanggalHariIni();
  const labelTanggal = formatTanggal(hariIni);
  const labelTanggalPanjang = formatTanggalPanjang(hariIni);
  const absensiHariIni = absensi.filter((item) => item.tanggal === hariIni);
  const adaAbsensiHariIni = absensiHariIni.length > 0;
  const pekerjaanTerpilih = filterPekerjaanMekanik(
    jadwalPembukuan,
    namaTerpilih,
  );

  useEffect(() => {
    if (modalTerbuka) inputNamaRef.current?.focus();
  }, [modalTerbuka]);

  const tutupModal = () => setModalTerbuka(false);
  const simpanAbsensi = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nama = namaMekanik.trim();
    if (!nama) return;

    const tanggal = tanggalHariIni();
    setAbsensi((lama) => [...lama, { namaMekanik: nama, tanggal }]);
    setNamaMekanik("");
    tutupModal();
  };

  return (
    <main className={styles.pembukuanPage} aria-label="Pembukuan mekanik">
      <header className={styles.pageHeader}>
        <div className={styles.pageHeaderRow}>
          <h1 className={styles.pageTitle}>Daftar Nama Mekanik dan Absensi</h1>
          <div className={styles.pageDate}>{labelTanggalPanjang}</div>
        </div>
        <div className={styles.pageHeaderLine} aria-hidden="true" />
      </header>
      <div className={styles.pembukuanLayout}>
      <aside
        className={styles.sidebarColumn}
        aria-label="Pencarian dan absensi mekanik"
      >
        <div className={styles.searchBox}>
          <SearchIcon strokeWidth={2} aria-hidden="true" />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Cari Nama Mekanik"
            aria-label="Cari nama mekanik"
          />
        </div>

        <div
          className={[
            styles.sidebarPanel,
            adaAbsensiHariIni ? styles.sidebarPanelWithAttendance : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {!adaAbsensiHariIni && (
            <DatabaseIcon className={styles.dbIcon} aria-hidden="true" />
          )}
          <div className={styles.attendanceHeader}>
            <div className={styles.emptyTitle}>
              {adaAbsensiHariIni ? "Nama Mekanik" : "Daftar Nama Mekanik"}
            </div>
            <div className={styles.attendanceDate}>{labelTanggal}</div>
          </div>
          {adaAbsensiHariIni && (
            <div className={styles.attendanceDivider} aria-hidden="true" />
          )}
          {!adaAbsensiHariIni ? (
            <div className={styles.emptyDesc}>
              Belum ada mekanik yang hadir hari ini.
            </div>
          ) : (
            <ul
              className={styles.mechanicList}
              aria-label={`Daftar mekanik hadir ${labelTanggal}`}
            >
              {absensiHariIni.map((item, indeks) => (
                <li key={`${item.tanggal}-${item.namaMekanik}-${indeks}`}>
                  <button
                    type="button"
                    className={[
                      styles.mechanicButton,
                      namaTerpilih === item.namaMekanik
                        ? styles.mechanicButtonActive
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-pressed={namaTerpilih === item.namaMekanik}
                    onClick={() => setNamaTerpilih(item.namaMekanik)}
                  >
                    {item.namaMekanik}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className={[
              styles.btnAdd,
              adaAbsensiHariIni ? styles.btnAttendanceBottom : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => setModalTerbuka(true)}
          >
            Absensi Mekanik
          </button>
        </div>
      </aside>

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
                  <td
                    className={styles.emptyCell}
                    colSpan={kolomJadwal.length}
                  >
                    <DatabaseIcon className={styles.dbIcon} aria-hidden="true" />
                    <div className={styles.emptyTitle}>Pilih Nama Mekanik</div>
                    <div className={styles.emptyDesc}>
                      Pilih nama di panel kiri untuk melihat pekerjaan.
                    </div>
                  </td>
                </tr>
              ) : pekerjaanTerpilih.length === 0 ? (
                <tr>
                  <td
                    className={styles.emptyCell}
                    colSpan={kolomJadwal.length}
                  >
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
      </div>

      {modalTerbuka && (
        <div
          className={`${styles.modalOverlay} ${styles.modalOverlayActive}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) tutupModal();
          }}
        >
          <form
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="absensi-mekanik-title"
            onSubmit={simpanAbsensi}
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
                onChange={(event) => setNamaMekanik(event.target.value)}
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
                className={styles.btnCancel}
                onClick={tutupModal}
              >
                Batal
              </button>
              <button type="submit" className={styles.btnAdd}>
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
