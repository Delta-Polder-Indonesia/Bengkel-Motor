import type { IconProps } from "./icon.types";

/** Geometri Sistem disalin dari HTML Tabelbase; warna disesuaikan ke repo. */
export function SystemMonitorIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" {...props}>
      <rect x="3" y="4" width="18" height="13" rx="2" fill="#f4f4f5" stroke="currentColor" />
      <path d="M8 21h8M12 17v4" stroke="currentColor" />
      <circle cx="17" cy="16" r="3" fill="#81b64c" stroke="currentColor" />
    </svg>
  );
}
