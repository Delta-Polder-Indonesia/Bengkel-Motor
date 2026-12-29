/**
 * pins.ts — data slot gambar untuk grid masonry.
 * ------------------------------------------------
 * Sebelumnya data ini menempel sebagai HTML yang ditulis berulang-ulang
 * (10 <article> hampir identik). Sekarang cukup satu array data;
 * urutan, label, variasi tinggi, dan ada/tidaknya footer disalin persis
 * dari HTML aslinya. Pemetaan variasi tinggi -> class CSS dilakukan
 * PinCard lewat PinCard.module.css miliknya sendiri.
 */

/**
 * Variasi tinggi kartu:
 * - tall   -> .hTall   (390px di PinCard.module.css)
 * - xtall  -> .hXtall  (470px)
 * - medium -> .hMedium (320px)
 * - short  -> .hShort  (210px)
 */
export type PinHeightVariant = "tall" | "xtall" | "medium" | "short";

export interface PinSlot {
  /** Nomor urut slot, sama seperti label aslinya ("Slot Gambar 1", dst). */
  id: number;
  /** Teks yang tampil di dalam kotak placeholder. */
  label: string;
  /** Variasi tinggi kartu (dipetakan ke class CSS oleh PinCard). */
  height: PinHeightVariant;
  /** Slot bernomor ganjil di HTML asli punya footer (judul kosong + tombol "…"). */
  hasFooter: boolean;
}

export const pinSlots: readonly PinSlot[] = [
  { id: 1, label: "Slot Gambar 1", height: "tall", hasFooter: true },
  { id: 2, label: "Slot Gambar 2", height: "short", hasFooter: false },
  { id: 3, label: "Slot Gambar 3", height: "xtall", hasFooter: true },
  { id: 4, label: "Slot Gambar 4", height: "short", hasFooter: false },
  { id: 5, label: "Slot Gambar 5", height: "xtall", hasFooter: true },
  { id: 6, label: "Slot Gambar 6", height: "short", hasFooter: false },
  { id: 7, label: "Slot Gambar 7", height: "xtall", hasFooter: true },
  { id: 8, label: "Slot Gambar 8", height: "short", hasFooter: false },
  { id: 9, label: "Slot Gambar 9", height: "xtall", hasFooter: true },
  { id: 10, label: "Slot Gambar 10", height: "short", hasFooter: false },
];
