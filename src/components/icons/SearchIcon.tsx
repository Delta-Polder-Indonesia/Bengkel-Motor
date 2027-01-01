import type { IconProps } from "./icon.types";

/**
 * SearchIcon — ikon kaca pembesar di kotak pencarian header,
 * disalin persis dari HTML asli. className-nya ("search-icon")
 * dipasang dari komponen pemiliknya, bukan dari dalam file ini.
 * Hanya penyesuaian JSX: `stroke-width` -> `strokeWidth`,
 * `stroke-linecap` -> `strokeLinecap`, `stroke-linejoin` -> `strokeLinejoin`.
 */
export function SearchIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
