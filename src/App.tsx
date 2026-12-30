import { useEffect, useState } from "react";
import { Sidebar, TopHeader, WorkshopPanel } from "./components";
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
  const [navTerbuka, setNavTerbuka] = useState(bacaPreferensiNav);
  const [kataKunciPencarian, setKataKunciPencarian] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(NAV_STORAGE_KEY, String(navTerbuka));
    } catch {
      // Preferensi navigasi opsional; panel tetap berfungsi tanpa storage.
    }
  }, [navTerbuka]);

  return (
    <>
      <Sidebar
        isExpanded={navTerbuka}
        onToggle={() => setNavTerbuka((terbuka) => !terbuka)}
      />
      <div className={styles.mainWrapper}>
        <TopHeader
          nilaiPencarian={kataKunciPencarian}
          onPencarianChange={setKataKunciPencarian}
        />
        <WorkshopPanel kataKunci={kataKunciPencarian} />
      </div>
    </>
  );
}
