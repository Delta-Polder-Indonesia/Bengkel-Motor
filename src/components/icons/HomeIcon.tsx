import type { IconProps } from "./icon.types";

/**
 * HomeIcon — ikon Beranda (rumah solid), disalin persis dari HTML asli.
 * Hanya penyesuaian JSX: `stroke-width` -> `strokeWidth`,
 * `stroke-linejoin` -> `strokeLinejoin`.
 */
export function HomeIcon(props: IconProps) {
  return (
    <svg viewBox="0.96 0.96 8.66 8.66" {...props}>
      <path
        d="m5.292 1.587-3.97 3.97v1.115l3.97-3.968L9.26 6.672V5.556Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth=".264583"
        strokeLinejoin="round"
      />
      <path
        fill="currentColor"
        d="M5.25 3.84a.133.133 0 0 0-.05.033L2.556 6.519a.134.134 0 0 0-.041.099v2.117c0 .069.063.132.132.132h1.72V6.618a.136.136 0 0 1 .09-.132.135.135 0 0 1 .042 0h1.587c.07 0 .133.063.133.132v2.249h1.72c.069 0 .132-.063.132-.132V6.618a.134.134 0 0 0-.042-.1L5.383 3.874a.135.135 0 0 0-.133-.033z"
      />
    </svg>
  );
}
