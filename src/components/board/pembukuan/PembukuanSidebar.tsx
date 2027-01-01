import { useState } from "react";
import type { KehadiranRingkas } from "../../../data";
import { DatabaseIcon, SearchIcon } from "../../icons";
import buttonStyles from "./PembukuanButtons.module.css";
import styles from "./PembukuanSidebar.module.css";

interface PembukuanSidebarProps {
  /** Mekanik yang sudah absen (Hadir) pada tanggal di header. */
  daftarHadir: KehadiranRingkas[];
  namaTerpilih: string | null;
  labelTanggal: string;
  onSelectMekanik: (nama: string) => void;
  onOpenModal: () => void;
}

/**
 * Pencarian, daftar hadir hari ini, dan pemilih mekanik. Daftar ini berasal
 * dari absensi yang sama dengan dropdown Nama Mekanik di Kasir, sehingga
 * mekanik yang tampil di sini selalu bisa dipilih saat BAYAR.
 */
export function PembukuanSidebar({
  daftarHadir,
  namaTerpilih,
  labelTanggal,
  onSelectMekanik,
  onOpenModal,
}: PembukuanSidebarProps) {
  const [kataKunci, setKataKunci] = useState("");
  const adaAbsensiHariIni = daftarHadir.length > 0;
  const kunci = kataKunci.trim().toLocaleLowerCase("id-ID");
  const tersaring = kunci
    ? daftarHadir.filter((item) =>
        item.nama.toLocaleLowerCase("id-ID").includes(kunci),
      )
    : daftarHadir;

  return (
    <aside className={styles.sidebarColumn} aria-label="Pencarian dan absensi mekanik">
      <div className={styles.searchBox}>
        <SearchIcon strokeWidth={2} aria-hidden="true" />
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Cari Nama Mekanik"
          aria-label="Cari nama mekanik"
          value={kataKunci}
          onChange={(event) => setKataKunci(event.target.value)}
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
          <div className={styles.emptyDesc}>Belum ada absensi.</div>
        ) : tersaring.length === 0 ? (
          <div className={styles.emptyDesc}>Tidak ada hasil.</div>
        ) : (
          <ul
            className={styles.mechanicList}
            aria-label={`Daftar mekanik hadir ${labelTanggal}`}
          >
            {tersaring.map((item) => {
              const aktif =
                namaTerpilih !== null &&
                namaTerpilih.toLocaleLowerCase("id-ID") ===
                  item.nama.toLocaleLowerCase("id-ID");
              return (
                <li key={item.mekanikId}>
                  <button
                    type="button"
                    className={[
                      styles.mechanicButton,
                      aktif ? styles.mechanicButtonActive : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-pressed={aktif}
                    onClick={() => onSelectMekanik(item.nama)}
                  >
                    <span className={styles.mechanicName}>{item.nama}</span>
                    <span className={styles.mechanicShift}>
                      Shift {item.shift.toLowerCase()}
                    </span>
                  </button>
                </li>
              );
            })}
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
