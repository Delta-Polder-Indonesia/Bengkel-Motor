import type { IconProps } from "./icon.types";

/** Geometri Servis disalin dari HTML Tabelbase; warna disesuaikan ke repo. */
export function ServiceMotorIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <rect x="2" y="4" width="20" height="14" rx="2" fill="#f4f4f5" stroke="currentColor" />
      <path d="M8 21h8M12 18v3" stroke="currentColor" />
      <circle cx="17" cy="17" r="3" fill="#81b64c" stroke="currentColor" />
    </svg>
  );
}
