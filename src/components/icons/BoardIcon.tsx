import type { IconProps } from "./icon.types";

/**
 * BoardIcon — ikon Papan / Kolase, disalin persis dari HTML asli.
 */
export function BoardIcon(props: IconProps) {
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
      <path d="M23 5a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v14a4 4 0 0 0 4 4h14a4 4 0 0 0 4-4zm-10 6V3h6a2 2 0 0 1 2 2v6zm8 8a2 2 0 0 1-2 2h-6v-8h8zM5 3h6v18H5a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2" />
    </svg>
  );
}
