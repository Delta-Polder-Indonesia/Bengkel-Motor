import type { AbsensiMekanik } from "../../../data";
import { DatabaseIcon, SearchIcon } from "../../icons";
import buttonStyles from "./PembukuanButtons.module.css";
import styles from "./PembukuanSidebar.module.css";

interface PembukuanSidebarProps {
  absensiHariIni: AbsensiMekanik[];
  adaAbsensiHariIni: boolean;
  namaTerpilih: string | null;
  labelTanggal: string;
  onSelectMekanik: (nama: string) => void;
  onOpenModal: () => void;
}

/** Pencarian, daftar hadir, dan pilih mekanik untuk tabel jadwal. */
export function PembukuanSidebar({
  absensiHariIni,
  adaAbsensiHariIni,
  namaTerpilih,
  labelTanggal,
  onSelectMekanik,
  onOpenModal,
}: PembukuanSidebarProps) {
  return (
    <aside className={styles.sidebarColumn} aria-label="Pencarian dan absensi mekanik">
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
                  onClick={() => onSelectMekanik(item.namaMekanik)}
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
            buttonStyles.btnAdd,
            adaAbsensiHariIni ? buttonStyles.btnAttendanceBottom : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={onOpenModal}
        >
          Absensi Mekanik
        </button>
      </div>
    </aside>
  );
}
