import type { IconProps } from "./icon.types";

/** Geometri Transaksi disalin dari HTML Tabelbase; warna disesuaikan ke repo. */
export function TransactionIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <rect x="4" y="3" width="14" height="18" rx="2" fill="#f4f4f5" stroke="currentColor" />
      <path d="M8 7h6M8 11h6M8 15h4" stroke="currentColor" />
      <circle cx="17" cy="17" r="3" fill="#81b64c" stroke="currentColor" />
    </svg>
  );
}
