import type { SVGProps } from "react";

/**
 * Tipe props bersama untuk semua komponen ikon.
 * Setiap ikon meneruskan SVGProps apa adanya ke elemen <svg>,
 * sehingga atribut asli HTML (viewBox, fill, stroke, dst) tetap bisa
 * dioverride dari tempat pemakaian tanpa mengubah file ikonnya.
 */
export type IconProps = SVGProps<SVGSVGElement>;
