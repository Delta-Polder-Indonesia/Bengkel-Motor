import type { IconProps } from "./icon.types";

/** Geometri Stok Barang disalin dari HTML Tabelbase; warna disesuaikan ke repo. */
export function StockBoxIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <path d="M4 7l8-4 8 4v10l-8 4-8-4V7z" fill="#f4f4f5" stroke="currentColor" />
      <path d="M4 7l8 4 8-4M12 11v10" stroke="currentColor" />
      <circle cx="17" cy="17" r="3" fill="#81b64c" stroke="currentColor" />
    </svg>
  );
}
