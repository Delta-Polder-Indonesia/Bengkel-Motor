import type { ReactNode } from "react";
// Style komponen ini terkurung di modulnya sendiri (bukan CSS global).
import styles from "./Tooltip.module.css";

/**
 * Tooltip — kartu hitam teks putih yang muncul di sisi tombol ikon
 * saat di-hover atau saat tombolnya mendapat fokus keyboard.
 *
 * Pemakaian:
 *   <Tooltip label="Beranda" side="right">
 *     <button type="button" aria-label="Beranda">…ikon…</button>
 *   </Tooltip>
 *
 * Catatan:
 * - Tombol pemicu WAJIB diberi `aria-label` yang sama dengan `label`,
 *   supaya namanya tetap terbaca screen reader. Jangan memakai atribut
 *   `title` bawaan browser pada tombol yang sama — tooltip native itu
 *   akan muncul dobel di belakang tooltip ini.
 * - `side="right"` untuk ikon sidebar. Tombol di tepi kanan layar
 *   (profil, dropdown akun, tombol "…" kartu) memakai `side="bottom"`
 *   dengan `align="end"` agar bubble tidak meluber keluar viewport.
 */

export type TooltipSide = "right" | "left" | "top" | "bottom";
export type TooltipAlign = "center" | "start" | "end";

export interface TooltipProps {
  /** Teks yang tampil di dalam kartu tooltip. */
  label: string;
  /** Sisi kemunculan bubble. Default "right" (di kanan ikon). */
  side?: TooltipSide;
  /** Perataan bubble untuk side "top"/"bottom". Default "center". */
  align?: TooltipAlign;
  /** Tombol/ikon pemicu yang dibungkus tooltip ini. */
  children: ReactNode;
}

const SIDE_CLASS_BY_SIDE: Record<TooltipSide, string> = {
  right: styles.sideRight,
  left: styles.sideLeft,
  top: styles.sideTop,
  bottom: styles.sideBottom,
};

const ALIGN_CLASS_BY_ALIGN: Record<TooltipAlign, string | undefined> = {
  center: undefined,
  start: styles.alignStart,
  end: styles.alignEnd,
};

export function Tooltip({
  label,
  side = "right",
  align = "center",
  children,
}: TooltipProps) {
  const bubbleClassName = [
    styles.tooltipBubble,
    SIDE_CLASS_BY_SIDE[side],
    // Perataan tepi hanya berlaku untuk bubble di atas/bawah pemicu.
    side === "top" || side === "bottom" ? ALIGN_CLASS_BY_ALIGN[align] : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={styles.tooltipWrapper}>
      <span className={bubbleClassName} role="tooltip">
        {label}
      </span>
      {children}
    </span>
  );
}
