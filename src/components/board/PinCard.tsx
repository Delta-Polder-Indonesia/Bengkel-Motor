// Ikon hanya diambil lewat pintu ikon (../icons), tidak langsung ke file ikonnya.
import { MoreHorizontalIcon } from "../icons";
// Tipe data hanya diambil lewat pintu data (../../data).
import type { PinHeightVariant, PinSlot } from "../../data";
// Tooltip hanya diambil lewat pintu tooltip (../tooltip).
import { Tooltip } from "../tooltip";
// Style kartu ini terkurung di modulnya sendiri (bukan CSS global).
import styles from "./PinCard.module.css";

interface PinCardProps {
  slot: PinSlot;
}

/**
 * Peta varian tinggi data -> nama class di PinCard.module.css.
 * Dulu class ini adalah string .h-tall/.h-xtall di CSS global;
 * sekarang ia adalah class ter-scope milik PinCard sendiri.
 */
const HEIGHT_CLASS_BY_VARIANT: Record<PinHeightVariant, string> = {
  tall: styles.hTall,
  xtall: styles.hXtall,
  medium: styles.hMedium,
  short: styles.hShort,
};

/**
 * PinCard — satu kartu pada grid masonry.
 * Bentuk HTML-nya sama persis dengan HTML asli; yang berubah hanya
 * sumber datanya: sekarang dibaca dari prop `slot` (lihat src/data/pins.ts),
 * bukan ditulis ulang sebagai <article> baru setiap kartu.
 * Tombol "…" pada footer kartu dibungkus Tooltip di bawahnya
 * (align="end" agar bubble tidak meluber keluar tepi kanan kartu terakhir).
 */
export function PinCard({ slot }: PinCardProps) {
  const heightClass = HEIGHT_CLASS_BY_VARIANT[slot.height];

  return (
    <article className={styles.pinCard}>
      <div className={`${styles.pinPlaceholderBox} ${heightClass}`}>
        <span>{slot.label}</span>
      </div>

      {slot.hasFooter ? (
        <div className={styles.pinFooter}>
          <div className={styles.pinTitleEmpty} />
          <Tooltip label="Opsi lainnya" side="bottom" align="end">
            <button type="button" className={styles.pinMoreBtn} aria-label="Opsi lainnya">
              <MoreHorizontalIcon />
            </button>
          </Tooltip>
        </div>
      ) : null}
    </article>
  );
}
