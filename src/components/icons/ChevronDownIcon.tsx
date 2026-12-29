import type { IconProps } from "./icon.types";

/**
 * ChevronDownIcon — panah bawah kecil pada tombol dropdown akun di header,
 * disalin persis dari HTML asli (width/height 16 sesuai pemakaian aslinya).
 * Hanya penyesuaian JSX: `stroke-width` -> `strokeWidth`,
 * `stroke-linecap` -> `strokeLinecap`, `stroke-linejoin` -> `strokeLinejoin`.
 */
export function ChevronDownIcon(props: IconProps) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}
