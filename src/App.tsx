import { useEffect, useState } from "react";
// Satu pintu komponen: App TIDAK import langsung ke file komponen.
import { CategoryBar, MasonryBoard, Sidebar, TopHeader } from "./components";
import styles from "./App.module.css";

const NAV_STORAGE_KEY = "navTerbuka";

function bacaPreferensiNav(): boolean {
  try {
    return window.localStorage.getItem(NAV_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export default function App() {
  // Status ini berarti sidebar dikunci terbuka, bukan sekadar sedang di-hover.
  const [navTerbuka, setNavTerbuka] = useState(bacaPreferensiNav);

  useEffect(() => {
    try {
      window.localStorage.setItem(NAV_STORAGE_KEY, String(navTerbuka));
    } catch {
      // Penyimpanan preferensi bersifat opsional; navigasi tetap berfungsi.
    }
  }, [navTerbuka]);

  return (
    <>
      <Sidebar
        isExpanded={navTerbuka}
        onToggle={() => setNavTerbuka((terbuka) => !terbuka)}
      />

      {/* Konten utama selalu mulai setelah rail 48px; panel terbuka menumpang di atasnya. */}
      <div className={styles.mainWrapper}>
        <TopHeader />
        <CategoryBar />
        <MasonryBoard />
      </div>
    </>
  );
}
