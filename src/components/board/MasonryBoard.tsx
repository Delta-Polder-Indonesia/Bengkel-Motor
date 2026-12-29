// Data slot hanya diambil lewat pintu data (../../data).
import { pinSlots } from "../../data";
import { PinCard } from "./PinCard";
// Style wadah grid ini terkurung di modulnya sendiri (bukan CSS global).
import styles from "./MasonryBoard.module.css";

/**
 * MasonryBoard — grid kartu kosong (template slot).
 * Merender setiap slot dari data/pins.ts menjadi satu PinCard.
 * Menambah/mengurangi slot cukup mengubah array di data/pins.ts.
 */
export function MasonryBoard() {
  return (
    <main className={styles.masonryContainer}>
      {pinSlots.map((slot) => (
        <PinCard key={slot.id} slot={slot} />
      ))}
    </main>
  );
}
