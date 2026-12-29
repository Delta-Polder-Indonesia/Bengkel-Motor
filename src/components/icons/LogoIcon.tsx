import type { IconProps } from "./icon.types";

/**
 * LogoIcon — disalin persis dari HTML asli (tombol logo di paling atas sidebar).
 * Hanya penyesuaian JSX: `stroke-width` -> `strokeWidth`,
 * `stroke-linecap` -> `strokeLinecap`, `stroke-linejoin` -> `strokeLinejoin`.
 */
export function LogoIcon(props: IconProps) {
  return (
    <svg
      viewBox="2.18 2.18 19.64 19.64"
      fill="none"
      strokeWidth="1.65"
      color="currentColor"
      {...props}
    >
      <path
        d="M19 21L5 21C3.89543 21 3 20.1046 3 19L3 5C3 3.89543 3.89543 3 5 3L19 3C20.1046 3 21 3.89543 21 5L21 19C21 20.1046 20.1046 21 19 21Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 21V3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 10L7.25 12L5.5 14"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
