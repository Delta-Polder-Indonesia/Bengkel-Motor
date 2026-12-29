import { useState } from "react";
// Satu pintu komponen: App TIDAK import langsung ke file komponen.
// Semua diambil dari barrel "./components" (src/components/index.ts).
import { CategoryBar, MasonryBoard, Sidebar, TopHeader } from "./components";
// Style App (fondasi variabel/reset/body + .mainWrapper) ada di modulnya sendiri;
// tidak ada lagi file CSS global yang menampung style semua komponen.
import styles from "./App.module.css";

export default function App() {
  // Keadaan sidebar kiri: false = tertutup (ikon saja), true = terbuka (dengan label).
  // State ini di sini (bukan di Sidebar) karena .mainWrapper juga harus
  // bergeser mengikuti lebar sidebar — lihat .mainWrapperExpanded.
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);

  const mainWrapperClassName = [
    styles.mainWrapper,
    isSidebarExpanded ? styles.mainWrapperExpanded : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      {/* PANEL NAVIGASI KIRI (SIDEBAR) */}
      <Sidebar
        isExpanded={isSidebarExpanded}
        onToggle={() => setIsSidebarExpanded((expanded) => !expanded)}
      />

      {/* AREA KANAN UTAMA */}
      <div className={mainWrapperClassName}>
        {/* HEADER PENCARIAN & PROFIL */}
        <TopHeader />

        {/* TAB KATEGORI ("Semua") */}
        <CategoryBar />

        {/* GRID KARTU KOSONG (TEMPLATE SLOT) */}
        <MasonryBoard />
      </div>
    </>
  );
}
