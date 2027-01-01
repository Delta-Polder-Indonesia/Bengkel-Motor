import type { IconProps } from "./icon.types";

/** Ikon laci kasir untuk aksi buka laci. Geometri disalin dari HTML sumber. */
export function CashDrawerIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
      <line x1="9" y1="15" x2="15" y2="15" />
    </svg>
  );
}
