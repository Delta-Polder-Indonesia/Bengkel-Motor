import type { IconProps } from "./icon.types";

/**
 * CreateIcon — ikon Buat (+), disalin persis dari HTML asli.
 */
export function CreateIcon(props: IconProps) {
  return (
    <svg
      aria-hidden="true"
      aria-label=""
      className="iconColorTransparentDarkGrayIcon_U icon_B iconBlock_B"
      height="24"
      role="img"
      viewBox="0 0 24 24"
      width="24"
      {...props}
    >
      <path d="M11 11H6v2h5v5h2v-5h5v-2h-5V6h-2zM5 1a4 4 0 0 0-4 4v14a4 4 0 0 0 4 4h14a4 4 0 0 0 4-4V5a4 4 0 0 0-4-4zm16 4v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h14a2 2 0 0 1 2 2" />
    </svg>
  );
}
