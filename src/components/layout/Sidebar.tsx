import { useState, type ComponentType } from "react";
// Ikon hanya diambil lewat pintu ikon (../icons), tidak langsung ke file ikonnya.
import {
  BellIcon,
  BoardIcon,
  CreateIcon,
  ExploreIcon,
  HomeIcon,
  LogoIcon,
  MessageIcon,
  SettingsIcon,
  type IconProps,
} from "../icons";
// Tooltip hanya diambil lewat pintu tooltip (../tooltip).
import { Tooltip } from "../tooltip";
// Style komponen ini terkurung di modulnya sendiri (bukan CSS global).
import styles from "./Sidebar.module.css";

/**
 * Sidebar — panel navigasi kiri yang bisa dibuka/ditutup.
 * --------------------------------------------------------
 * - Tertutup (bawaan): lebar 72px, hanya ikon; tooltip tampil di kanan ikon.
 * - Terbuka: lebar 260px, label teks tampil di samping ikon.
 * State terbukanya dipegang App.tsx (karena .mainWrapper juga harus
 * bergeser mengikuti lebar sidebar); komponen ini hanya menerima props.
 * Tombol paling atas (ikon panel) adalah tombol expand/collapse-nya.
 */

type NavItemId =
  | "home"
  | "explore"
  | "board"
  | "create"
  | "updates"
  | "messages"
  | "settings";

interface SidebarNavItem {
  id: NavItemId;
  title: string;
  Icon: ComponentType<IconProps>;
  /** Hanya untuk Notifikasi: titik merah kecil di pojok ikon lonceng. */
  showNotificationDot?: boolean;
}

const TOP_NAV_ITEMS: readonly SidebarNavItem[] = [
  { id: "home", title: "Beranda", Icon: HomeIcon },
  { id: "explore", title: "Pembukuan", Icon: ExploreIcon },
  { id: "board", title: "Tabelbase", Icon: BoardIcon },
  { id: "create", title: "Tambah produk", Icon: CreateIcon },
  { id: "updates", title: "Notifikasi", Icon: BellIcon, showNotificationDot: true },
  { id: "messages", title: "Pesan", Icon: MessageIcon },
];

const BOTTOM_NAV_ITEM: SidebarNavItem = {
  id: "settings",
  title: "Pengaturan",
  Icon: SettingsIcon,
};

interface ToggleButtonProps {
  isExpanded: boolean;
  onToggle: () => void;
}

/** Tombol expand/collapse di paling atas sidebar (ikon panel). */
function ToggleButton({ isExpanded, onToggle }: ToggleButtonProps) {
  const toggleLabel = isExpanded ? "Tutup sidebar" : "Expand sidebar";

  const className = [
    styles.navBtn,
    styles.logoBtn,
    isExpanded ? styles.navBtnExpanded : undefined,
    isExpanded ? styles.toggleBtnExpanded : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Tooltip label={toggleLabel} side="right">
      <button
        type="button"
        className={className}
        aria-label={toggleLabel}
        aria-expanded={isExpanded}
        aria-controls="app-sidebar"
        onClick={onToggle}
      >
        <LogoIcon />
      </button>
    </Tooltip>
  );
}

interface NavButtonProps {
  item: SidebarNavItem;
  isActive: boolean;
  isExpanded: boolean;
  onSelect: (id: NavItemId) => void;
}

function NavButton({ item, isActive, isExpanded, onSelect }: NavButtonProps) {
  const NavIcon = item.Icon;

  const className = [
    styles.navBtn,
    isExpanded ? styles.navBtnExpanded : undefined,
    isActive ? styles.active : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  const button = (
    <button
      type="button"
      className={className}
      // Saat tertutup tombol hanya ikon, jadi namanya dari aria-label;
      // saat terbuka nama tombol dibaca dari teks label yang terlihat.
      aria-label={isExpanded ? undefined : item.title}
      onClick={() => onSelect(item.id)}
    >
      <NavIcon />
      {isExpanded ? <span className={styles.navLabel}>{item.title}</span> : null}
      {item.showNotificationDot ? <span className={styles.notificationDot} /> : null}
    </button>
  );

  // Saat terbuka labelnya sudah terlihat, tooltip tidak diperlukan lagi.
  return isExpanded ? (
    button
  ) : (
    <Tooltip label={item.title} side="right">
      {button}
    </Tooltip>
  );
}

export interface SidebarProps {
  /** true = sidebar terbuka (260px, label tampil); false = tertutup (72px, ikon saja). */
  isExpanded: boolean;
  /** Dipanggil saat tombol expand/collapse di paling atas diklik. */
  onToggle: () => void;
}

export function Sidebar({ isExpanded, onToggle }: SidebarProps) {
  // Di HTML asli, tombol Beranda (rumah) yang berstatus aktif di awal.
  const [activeNavId, setActiveNavId] = useState<NavItemId>("home");
  const sidebarClassName = [styles.sidebar, isExpanded ? styles.sidebarExpanded : undefined]
    .filter(Boolean)
    .join(" ");

  const sidebarTopClassName = [
    styles.sidebarTop,
    isExpanded ? styles.sidebarTopExpanded : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  const sidebarBottomClassName = [
    styles.sidebarBottom,
    isExpanded ? styles.sidebarBottomExpanded : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <aside id="app-sidebar" className={sidebarClassName} aria-label="Navigasi Utama">
      <div className={sidebarTopClassName}>
        <ToggleButton isExpanded={isExpanded} onToggle={onToggle} />

        {TOP_NAV_ITEMS.map((item) => (
          <NavButton
            key={item.id}
            item={item}
            isActive={item.id === activeNavId}
            isExpanded={isExpanded}
            onSelect={setActiveNavId}
          />
        ))}
      </div>

      {/* Ikon Pengaturan di Bawah */}
      <div className={sidebarBottomClassName}>
        <NavButton
          item={BOTTOM_NAV_ITEM}
          isActive={BOTTOM_NAV_ITEM.id === activeNavId}
          isExpanded={isExpanded}
          onSelect={setActiveNavId}
        />
      </div>
    </aside>
  );
}
