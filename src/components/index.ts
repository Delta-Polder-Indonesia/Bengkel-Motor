/**
 * ============================================================
 *  SATU PINTU KOMPONEN (barrel file utama)
 * ============================================================
 * File inilah satu-satunya jalan keluar folder `components/`.
 *
 * Aturan mainnya:
 * 1. Kode di LUAR folder ini (App.tsx, main.tsx, dst) hanya boleh
 *    import komponen dari sini:  import { Sidebar } from "./components";
 *    Tidak boleh import langsung ke "layout/Sidebar.tsx" dsb.
 * 2. Di dalam folder ini, ikon selalu diambil lewat pintu ikon
 *    ("../icons" -> icons/index.ts), dan komponen antar-kelompok
 *    (layout, board) diambil lewat index kelompoknya masing-masing.
 * 3. File dalam satu kelompok yang sama boleh import langsung ke
 *    file saudaranya (mis. MasonryBoard -> PinCard) supaya tidak
 *    terjadi barrel melingkar (circular import).
 *
 * Cara menambah komponen baru:
 * 1. Buat file komponennya di kelompok yang sesuai (layout/ atau board/).
 * 2. Export dari index kelompoknya (layout/index.ts atau board/index.ts).
 * 3. Tambahkan satu baris re-export di file ini.
 * ============================================================
 */

export type { IconProps } from "./icons";
export {
  BellIcon,
  BoardIcon,
  CameraSearchIcon,
  ChevronDownIcon,
  CreateIcon,
  ExploreIcon,
  HomeIcon,
  LogoIcon,
  MessageIcon,
  MoreHorizontalIcon,
  SearchIcon,
  SettingsIcon,
} from "./icons";

export type { TooltipAlign, TooltipProps, TooltipSide } from "./tooltip";
export { Tooltip } from "./tooltip";

export { Sidebar, TopHeader } from "./layout";
export { CategoryBar, MasonryBoard, PinCard } from "./board";
