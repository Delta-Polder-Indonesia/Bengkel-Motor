import type { IconProps } from "./icon.types";

/** Nota bergambar jam kecil: tombol riwayat nota harian di kalkulator kasir. */
export function ReceiptHistoryIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M5 3h11v12.5l-1.8-1.3-1.9 1.3-1.8-1.3-1.9 1.3-1.6-1.1V3z"
        fill="#f4f4f5"
        stroke="currentColor"
      />
      <path d="M8 7h6M8 10.5h4" stroke="currentColor" />
      <circle cx="17.5" cy="16.5" r="3.2" fill="#ffffff" stroke="currentColor" />
      <path d="M17.5 14.9v1.8l1.2.7" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
