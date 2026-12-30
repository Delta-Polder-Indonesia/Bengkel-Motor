import type { IconProps } from "./icon.types";

/** Chevron kanan yang dapat diputar saat folder arsip dibuka. */
export function ChevronRightIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <polyline points="9 6 15 12 9 18" />
    </svg>
  );
}
