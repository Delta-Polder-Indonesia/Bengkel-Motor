import type { CSSProperties } from "react";
// Ikon hanya diambil lewat pintu ikon (../icons).
import { ChevronDownIcon } from "../icons";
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
 * ["Oli", "4 tak", "AHM"] menjadi Oli → 4 tak → AHM;
 * ["Rem", "Nissin"] menjadi Rem → Nissin. Urutan mengikuti data.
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

const kunciJalur = (jalur: readonly string[]): string => jalur.join(" / ");

interface FilterNavProps {
  pohon: NavNode[];
  jalurTerpilih: readonly string[];
  terbuka: ReadonlySet<string>;
  onPilih: (jalur: string[]) => void;
  onSemua: () => void;
}

/**
 * FilterNav — tangga filter kiri: Semua Barang, lalu kategori yang bisa
 * dibuka bertingkat (Oli → 4 tak → AHM). Klik satu titik untuk menyaring
 * tabel sekaligus membuka anaknya; klik titik yang sama lagi untuk turun
 * satu level.
 */
export function FilterNav({
  pohon,
  jalurTerpilih,
  terbuka,
  onPilih,
  onSemua,
}: FilterNavProps) {
  const semuaAktif = jalurTerpilih.length === 0;

  return (
    <nav className={styles.filterNav} aria-label="Navigasi jenis barang">
      <button
        type="button"
        className={[
          styles.navButton,
          styles.navButtonTop,
          semuaAktif ? styles.navButtonActive : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-pressed={semuaAktif}
        onClick={onSemua}
      >
        Semua Barang
      </button>

      <ul className={styles.navList}>
        {pohon.map((node) => (
          <NavCabang
            key={node.label}
            node={node}
            jalur={[node.label]}
            jalurTerpilih={jalurTerpilih}
            terbuka={terbuka}
            onPilih={onPilih}
            kedalaman={0}
          />
        ))}
      </ul>
    </nav>
  );
}

interface NavCabangProps {
  node: NavNode;
  jalur: string[];
  jalurTerpilih: readonly string[];
  terbuka: ReadonlySet<string>;
  onPilih: (jalur: string[]) => void;
  kedalaman: number;
}

function NavCabang({
  node,
  jalur,
  jalurTerpilih,
  terbuka,
  onPilih,
  kedalaman,
}: NavCabangProps) {
  const terbukaNode = terbuka.has(kunciJalur(jalur));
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
        <span className={styles.navChevron} aria-hidden="true">
          {punyaAnak && (
            <ChevronDownIcon
              className={terbukaNode ? styles.chevronDown : styles.chevronRight}
            />
          )}
        </span>
        <span className={styles.navLabel}>{node.label}</span>
      </button>

      {punyaAnak && terbukaNode && (
        <ul
          className={styles.navList}
          style={{ "--kedalaman": kedalaman + 1 } as CSSProperties}
        >
          {node.children.map((anak) => (
            <NavCabang
              key={anak.label}
              node={anak}
              jalur={[...jalur, anak.label]}
              jalurTerpilih={jalurTerpilih}
              terbuka={terbuka}
              onPilih={onPilih}
              kedalaman={kedalaman + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
