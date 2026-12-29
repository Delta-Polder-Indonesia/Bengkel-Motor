import type { IconProps } from "./icon.types";

/**
 * MoreHorizontalIcon — ikon titik-tiga horizontal (..) pada footer kartu pin,
 * disalin persis dari HTML asli (width/height 16 sesuai pemakaian aslinya).
 */
export function MoreHorizontalIcon(props: IconProps) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" {...props}>
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}
