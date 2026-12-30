// Ikon hanya diambil lewat pintu ikon (../icons), tidak langsung ke file ikonnya.
import { CameraSearchIcon, ChevronDownIcon, SearchIcon } from "../icons";
// Tooltip hanya diambil lewat pintu tooltip (../tooltip).
import { Tooltip } from "../tooltip";
// Style komponen ini terkurung di modulnya sendiri (bukan CSS global).
import styles from "./TopHeader.module.css";

interface TopHeaderProps {
  nilaiPencarian: string;
  onPencarianChange: (nilai: string) => void;
}

/**
 * TopHeader — header atas: kotak pencarian + kontrol profil.
 * Pencarian dikendalikan oleh App supaya field di header dan tabel
 * inventaris selalu memakai kata kunci yang sama.
 * Tombol-tombol ikonnya dibungkus Tooltip di bawahnya; untuk profil &
 * dropdown akun dipakai align="end" karena posisinya di tepi kanan layar.
 */
export function TopHeader({
  nilaiPencarian,
  onPencarianChange,
}: TopHeaderProps) {
  return (
    <header className={styles.topHeader}>
      <div className={styles.searchContainer}>
        <SearchIcon className={styles.searchIcon} />
        <input
          type="search"
          className={styles.searchInput}
          placeholder="Cari nama barang"
          aria-label="Cari nama barang"
          value={nilaiPencarian}
          onChange={(event) => onPencarianChange(event.target.value)}
        />
        <Tooltip label="Cari berdasarkan gambar" side="bottom">
          <button
            type="button"
            className={styles.cameraSearchBtn}
            aria-label="Cari berdasarkan gambar"
          >
            <CameraSearchIcon />
          </button>
        </Tooltip>
      </div>

      <div className={styles.profileControls}>
        <Tooltip label="Profil Anda" side="bottom" align="end">
          <button type="button" className={styles.avatarBtn} aria-label="Profil Anda">
            <div className={styles.avatarCircle}>T</div>
          </button>
        </Tooltip>
        <Tooltip label="Akun dan opsi lainnya" side="bottom" align="end">
          <button
            type="button"
            className={styles.dropdownBtn}
            aria-label="Akun dan opsi lainnya"
          >
            <ChevronDownIcon />
          </button>
        </Tooltip>
      </div>
    </header>
  );
}
