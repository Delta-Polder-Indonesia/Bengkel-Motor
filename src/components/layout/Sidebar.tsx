import { useState, type ComponentType } from "react";
// Ikon hanya diambil lewat pintu ikon (../icons).
import {
  BellIcon,
  BoardIcon,
  CartIcon,
  CreateIcon,
  ExploreIcon,
  HomeIcon,
  MessageIcon,
  SettingsIcon,
  type IconProps,
} from "../icons";
import { Tooltip } from "../tooltip";
import styles from "./Sidebar.module.css";

export type NavItemId =
  | "home"
  | "kasir"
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
  { id: "kasir", title: "Kasir", Icon: CartIcon },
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

interface NavButtonProps {
  item: SidebarNavItem;
  isActive: boolean;
  isExpanded: boolean;
  /** Jumlah barang yang menunggu di tabel kasir. */
  jumlahKasir: number;
  /** Jumlah motor yang masih dikerjakan di toko. */
  jumlahNotifikasi: number;
  onSelect: (id: NavItemId) => void;
}

function NavButton({
  item,
  isActive,
  isExpanded,
  jumlahKasir,
  jumlahNotifikasi,
  onSelect,
}: NavButtonProps) {
  const NavIcon = item.Icon;
  const jumlahLencana =
    item.id === "kasir"
      ? jumlahKasir
      : item.id === "updates"
        ? jumlahNotifikasi
        : 0;
  const labelTooltip =
    item.id === "kasir" && jumlahLencana > 0
      ? `${item.title} (${jumlahLencana} barang)`
      : item.id === "updates" && jumlahLencana > 0
        ? `${item.title} (${jumlahLencana} motor di toko)`
        : item.title;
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
      aria-label={isExpanded ? undefined : labelTooltip}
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
      {jumlahLencana > 0 ? (
        <span className={styles.lencanaKasir}>{jumlahLencana}</span>
      ) : null}
    </button>
  );

  return isExpanded ? button : (
    <Tooltip label={labelTooltip} side="right">
      {button}
    </Tooltip>
  );
}

export interface SidebarProps {
  /** Status terkunci: hover tidak mengubah preferensi ini. */
  isExpanded: boolean;
  /** Jumlah barang yang sudah menunggu di tabel kasir. */
  jumlahKasir?: number;
  /** Jumlah motor yang masih dikerjakan di toko, tampil pada ikon lonceng. */
  jumlahNotifikasi?: number;
  onToggle: () => void;
  /** Memberi tahu App panel konten yang dipilih tanpa memindahkan state aktif. */
  onNavigate?: (id: NavItemId) => void;
}

export function Sidebar({
  isExpanded: isPinnedOpen,
  jumlahKasir = 0,
  jumlahNotifikasi = 0,
  onNavigate,
}: SidebarProps) {
  const [activeNavId, setActiveNavId] = useState<NavItemId>("home");
  const [navHover, setNavHover] = useState(false);
  const isExpanded = isPinnedOpen || navHover;

  const pilihNav = (id: NavItemId) => {
    setActiveNavId(id);
    onNavigate?.(id);
  };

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
        <div className={`${styles.brand} ${isExpanded ? styles.brandExpanded : styles.brandCollapsed}`} aria-label="Bengkel Motor">
          <img className={styles.brandMark} src={`${import.meta.env.BASE_URL}logo-bengkel-motor.svg`} alt="" aria-hidden="true" />
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={styles.brandWordmark}
            viewBox="0 0 510 90"
            role="img"
            aria-labelledby="brand-title"
          >
            <title id="brand-title">Bengkel Motor</title>
            <defs>
              <linearGradient id="brand-metal" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="50%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#64748B" />
              </linearGradient>
              <linearGradient id="brand-accent" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F97316" />
                <stop offset="55%" stopColor="#EF4444" />
                <stop offset="100%" stopColor="#B91C1C" />
              </linearGradient>
            </defs>
            <text x="8" y="68" fontFamily="Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif" fontSize="60" fontStyle="italic" letterSpacing="3" stroke="#0F172A" strokeWidth="6" paintOrder="stroke fill" fill="url(#brand-metal)">BENGKEL</text>
            <text x="294" y="68" fontFamily="Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif" fontSize="60" fontStyle="italic" letterSpacing="3" stroke="#0F172A" strokeWidth="6" paintOrder="stroke fill" fill="url(#brand-accent)">MOTOR</text>
          </svg>
        </div>

        {TOP_NAV_ITEMS.map((item) => (
          <NavButton
            key={item.id}
            item={item}
            isActive={item.id === activeNavId}
            isExpanded={isExpanded}
            jumlahKasir={jumlahKasir}
            jumlahNotifikasi={jumlahNotifikasi}
            onSelect={pilihNav}
          />
        ))}
      </div>

      <div className={sidebarBottomClassName}>
        <NavButton
          item={BOTTOM_NAV_ITEM}
          isActive={BOTTOM_NAV_ITEM.id === activeNavId}
          isExpanded={isExpanded}
          jumlahKasir={jumlahKasir}
          jumlahNotifikasi={jumlahNotifikasi}
          onSelect={pilihNav}
        />
      </div>
    </aside>
  );
}
