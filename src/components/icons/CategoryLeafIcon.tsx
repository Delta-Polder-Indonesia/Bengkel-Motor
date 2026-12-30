import type { IconProps } from "./icon.types";

/** Ikon titik pada baris merek/daun kategori. */
export function CategoryLeafIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
