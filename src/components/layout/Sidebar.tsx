import { useState, type ComponentType } from "react";
// Ikon hanya diambil lewat pintu ikon (../icons).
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
import { Tooltip } from "../tooltip";
import styles from "./Sidebar.module.css";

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
  isPinnedOpen: boolean;
  onToggle: () => void;
}

function ToggleButton({ isPinnedOpen, onToggle }: ToggleButtonProps) {
  const toggleLabel = isPinnedOpen ? "Tutup sidebar" : "Buka sidebar";

  return (
    <Tooltip label={toggleLabel} side="right">
      <button
        type="button"
        className={`${styles.navBtn} ${styles.logoBtn} ${styles.toggleButton}`}
        aria-label={toggleLabel}
        aria-expanded={isPinnedOpen}
        aria-controls="app-sidebar"
        onClick={onToggle}
      >
        <span className={styles.navIcon} aria-hidden="true">
          <LogoIcon />
        </span>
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
      <span className={styles.navIcon} aria-hidden="true">
        <NavIcon />
      </span>
      <span
        className={`${styles.navLabel} ${isExpanded ? styles.navLabelVisible : ""}`}
        aria-hidden={!isExpanded}
      >
        {item.title}
      </span>
      {item.showNotificationDot ? <span className={styles.notificationDot} /> : null}
    </button>
  );

  return isExpanded ? button : (
    <Tooltip label={item.title} side="right">
      {button}
    </Tooltip>
  );
}

export interface SidebarProps {
  /** Status terkunci: hover tidak mengubah preferensi ini. */
  isExpanded: boolean;
  onToggle: () => void;
}

export function Sidebar({ isExpanded: isPinnedOpen, onToggle }: SidebarProps) {
  const [activeNavId, setActiveNavId] = useState<NavItemId>("home");
  const [navHover, setNavHover] = useState(false);
  const isExpanded = isPinnedOpen || navHover;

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
    <aside
      id="app-sidebar"
      className={`${styles.sidebar} ${isExpanded ? styles.sidebarExpanded : ""}`}
      aria-label="Navigasi Utama"
      onMouseEnter={() => {
        if (!isPinnedOpen) setNavHover(true);
      }}
      onMouseLeave={() => setNavHover(false)}
    >
      <div className={sidebarTopClassName}>
        <ToggleButton isPinnedOpen={isPinnedOpen} onToggle={onToggle} />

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
