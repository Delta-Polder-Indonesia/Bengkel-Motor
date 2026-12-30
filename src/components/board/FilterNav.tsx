import {
  CategoryFolderIcon,
  CategoryLeafIcon,
  ChevronDownIcon,
  GridCategoryIcon,
  ToggleAllCategoriesIcon,
} from "../icons";
// Data hanya diambil lewat pintu data (../../data).
import type { Barang } from "../../data";
// Style komponen ini terkurung di modulnya sendiri.
import styles from "./FilterNav.module.css";

/** Satu titik pada tangga navigasi: label + anak (jika ada). */
export interface NavNode {
  label: string;
  children: NavNode[];
}

/**
 * Susun tangga navigasi dari jalur tiap barang.
 * ["Oli", "4 tak", "AHM"] untuk oli, atau ["Rem", "Nissin"]
 * untuk kategori tanpa jenis.
 */
export function bangunPohonNav(daftarBarang: Barang[]): NavNode[] {
  const akar: NavNode[] = [];
  for (const barang of daftarBarang) {
    let tingkat = akar;
    for (const segmen of barang.jalur) {
      let node = tingkat.find((item) => item.label === segmen);
      if (!node) {
        node = { label: segmen, children: [] };
        tingkat.push(node);
      }
      tingkat = node.children;
    }
  }
  return akar;
}

/** True bila dua jalur panjangnya sama dan setiap segmennya identik. */
export function samaJalur(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((segmen, i) => segmen === b[i]);
}

const kunciJalur = (jalur: string[]) => jalur.join(" / ");

/** Kumpulkan kunci semua folder agar tombol buka/tutup semua bekerja serentak. */
export function kumpulkanJalurKategori(pohon: NavNode[]): string[] {
  const kunci: string[] = [];

  const kunjungi = (nodes: NavNode[], parent: string[] = []) => {
    nodes.forEach((node) => {
      const jalur = [...parent, node.label];
      if (node.children.length > 0) {
        kunci.push(kunciJalur(jalur));
        kunjungi(node.children, jalur);
      }
    });
  };

  kunjungi(pohon);
  return kunci;
}

/** Hitung jumlah daun (merek/barang) pada sebuah kategori. */
function hitungDaun(node: NavNode): number {
  if (node.children.length === 0) return 1;
  return node.children.reduce((total, child) => total + hitungDaun(child), 0);
}

interface FilterNavProps {
  pohon: NavNode[];
  jalurTerpilih: readonly string[];
  terbuka: ReadonlySet<string>;
  semuaTerbuka: boolean;
  onPilih: (jalur: string[]) => void;
  onSemua: () => void;
  onToggleSemua: () => void;
}

/** Panel navigasi kategori dengan header, tree, dan badge. */
export function FilterNav({
  pohon,
  jalurTerpilih,
  terbuka,
  semuaTerbuka,
  onPilih,
  onSemua,
  onToggleSemua,
}: FilterNavProps) {
  const semuaAktif = jalurTerpilih.length === 0;

  return (
    <nav className={styles.filterNav} aria-label="Navigasi kategori barang">
      <div
        className={[
          styles.sidebarHeader,
          semuaAktif ? styles.sidebarHeaderActive : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <button
          type="button"
          className={styles.headerMain}
          aria-pressed={semuaAktif}
          onClick={onSemua}
        >
          <GridCategoryIcon className={styles.headerIcon} />
          <span>Semua Barang</span>
        </button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Buka atau tutup semua folder"
          aria-expanded={semuaTerbuka}
          title="Buka / Tutup Semua Kategori"
          onClick={onToggleSemua}
        >
          <ToggleAllCategoriesIcon />
        </button>
      </div>

      <div className={styles.treeBody}>
        <ul className={styles.navList}>
          {pohon.map((node) => (
            <NavCabang
              key={node.label}
              node={node}
              jalur={[node.label]}
              jalurTerpilih={jalurTerpilih}
              terbuka={terbuka}
              onPilih={onPilih}
            />
          ))}
        </ul>
      </div>
    </nav>
  );
}

interface NavCabangProps {
  node: NavNode;
  jalur: string[];
  jalurTerpilih: readonly string[];
  terbuka: ReadonlySet<string>;
  onPilih: (jalur: string[]) => void;
}

function NavCabang({
  node,
  jalur,
  jalurTerpilih,
  terbuka,
  onPilih,
}: NavCabangProps) {
  const kunci = kunciJalur(jalur);
  const terbukaNode = terbuka.has(kunci);
  const terpilih = samaJalur(jalurTerpilih, jalur);
  const punyaAnak = node.children.length > 0;

  return (
    <li className={styles.navItem}>
      <button
        type="button"
        className={[
          styles.navButton,
          terpilih ? styles.navButtonActive : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-expanded={punyaAnak ? terbukaNode : undefined}
        aria-pressed={terpilih}
        onClick={() => onPilih(jalur)}
      >
        <span className={styles.rowLeft}>
          {punyaAnak && (
            <span className={styles.navChevron} aria-hidden="true">
              <ChevronDownIcon
                className={terbukaNode ? styles.chevronDown : styles.chevronRight}
              />
            </span>
          )}
          {punyaAnak ? (
            <CategoryFolderIcon className={styles.nodeIcon} />
          ) : (
            <CategoryLeafIcon className={styles.nodeIcon} />
          )}
          <span
            className={[
              styles.navLabel,
              punyaAnak ? styles.categoryLabel : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {node.label}
          </span>
        </span>
        {punyaAnak && (
          <span className={styles.countBadge}>{hitungDaun(node)}</span>
        )}
      </button>

      {punyaAnak && terbukaNode && (
        <ul className={`${styles.navList} ${styles.navChildren}`}>
          {node.children.map((anak) => (
            <NavCabang
              key={anak.label}
              node={anak}
              jalur={[...jalur, anak.label]}
              jalurTerpilih={jalurTerpilih}
              terbuka={terbuka}
              onPilih={onPilih}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
