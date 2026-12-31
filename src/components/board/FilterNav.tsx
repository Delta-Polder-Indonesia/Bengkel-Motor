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
  /** Foto merek opsional; tanpa foto, panel memakai inisial sebagai placeholder. */
  foto?: string;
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
    for (let index = 0; index < barang.jalur.length; index += 1) {
      const segmen = barang.jalur[index];
      let node = tingkat.find((item) => item.label === segmen);
      if (!node) {
        node = { label: segmen, children: [] };
        tingkat.push(node);
      }
      if (index === barang.jalur.length - 1 && barang.fotoMerek) {
        node.foto = barang.fotoMerek;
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
  /** True saat merek Oli pada subfolder tertutup ditampilkan sebagai ikon. */
  horizontal?: boolean;
}

function NavCabang({
  node,
  jalur,
  jalurTerpilih,
  terbuka,
  onPilih,
  horizontal = false,
}: NavCabangProps) {
  const kunci = kunciJalur(jalur);
  const terbukaNode = terbuka.has(kunci);
  const terpilih = samaJalur(jalurTerpilih, jalur);
  const punyaAnak = node.children.length > 0;
  const adalahOli = jalur[0] === "Oli";
  const subfolderOli = adalahOli && punyaAnak && jalur.length > 1;

  if (!punyaAnak) {
    if (horizontal) {
      return (
        <li className={styles.navItem}>
          <button
            type="button"
            className={[
              styles.partIconButton,
              terpilih ? styles.partIconButtonActive : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={node.label}
            aria-pressed={terpilih}
            onClick={() => onPilih(jalur)}
          >
            <PartImage nama={node.label} foto={node.foto} />
          </button>
        </li>
      );
    }

    return (
      <li className={styles.navItem}>
        <button
          type="button"
          className={[
            styles.navButton,
            adalahOli ? styles.partRow : "",
            terpilih ? styles.navButtonActive : "",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-pressed={terpilih}
          onClick={() => onPilih(jalur)}
        >
          <span className={styles.rowLeft}>
            {adalahOli ? (
              <PartImage nama={node.label} foto={node.foto} />
            ) : (
              <CategoryLeafIcon className={styles.nodeIcon} />
            )}
            <span className={styles.navLabel}>{node.label}</span>
          </span>
        </button>
      </li>
    );
  }

  // Hanya subfolder Oli yang tetap merender anak saat tertutup. Root
  // kategori dan kategori lain mempertahankan perilaku asli.
  const tampilkanAnak = punyaAnak && (terbukaNode || subfolderOli);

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

      {tampilkanAnak && (
        <ul
          className={[
            styles.navList,
            styles.navChildren,
            subfolderOli && !terbukaNode ? styles.navChildrenCollapsed : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {node.children.map((anak) => (
            <NavCabang
              key={anak.label}
              node={anak}
              jalur={[...jalur, anak.label]}
              jalurTerpilih={jalurTerpilih}
              terbuka={terbuka}
              onPilih={onPilih}
              horizontal={subfolderOli && !terbukaNode}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function PartImage({ nama, foto }: { nama: string; foto?: string }) {
  if (foto) {
    return (
      <img
        className={styles.partImage}
        src={foto}
        alt=""
        width={28}
        height={28}
      />
    );
  }

  return (
    <span
      className={`${styles.partImage} ${styles.partImageFallback}`}
      aria-hidden="true"
    >
      {inisialMerek(nama)}
    </span>
  );
}

function inisialMerek(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "?";
  if (kata.length === 1) return kata[0].slice(0, 2).toLocaleUpperCase("id-ID");
  return kata
    .slice(0, 2)
    .map((bagian) => bagian[0])
    .join("")
    .toLocaleUpperCase("id-ID");
}
