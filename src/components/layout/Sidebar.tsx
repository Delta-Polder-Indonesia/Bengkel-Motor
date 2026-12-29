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
 * State terbukanya dipegang App.tsx karena .mainWrapper ikut bergeser.
 * Tombol toggle diposisikan independen dari lebar sidebar agar koordinat
 * dan ukuran ikon tetap sama pada kedua keadaan.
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

/** Tombol toggle tetap berada pada koordinat yang sama saat sidebar berubah lebar. */
function ToggleButton({ isExpanded, onToggle }: ToggleButtonProps) {
  const toggleLabel = isExpanded ? "Tutup sidebar" : "Expand sidebar";

  return (
    <Tooltip label={toggleLabel} side="right">
      <button
        type="button"
        className={`${styles.navBtn} ${styles.logoBtn} ${styles.toggleButton}`}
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
      aria-label={isExpanded ? undefined : item.title}
      onClick={() => onSelect(item.id)}
    >
      <NavIcon />
      <span
        className={`${styles.navLabel} ${isExpanded ? styles.navLabelVisible : ""}`}
        aria-hidden={!isExpanded}
      >
        {item.title}
      </span>
      {item.showNotificationDot ? <span className={styles.notificationDot} /> : null}
    </button>
  );

  // Tooltip hanya membungkus tombol pada mode ringkas.
  return isExpanded ? (
    button
  ) : (
    <Tooltip label={item.title} side="right">
      {button}
    </Tooltip>
  );
}

export interface SidebarProps {
  /** true = sidebar terbuka (260px, label tampil); false = ringkas (72px). */
  isExpanded: boolean;
  /** Dipanggil saat tombol expand/collapse di paling atas diklik. */
  onToggle: () => void;
}

export function Sidebar({ isExpanded, onToggle }: SidebarProps) {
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
