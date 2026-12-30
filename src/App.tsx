import { useEffect, useState } from "react";
import {
  PembukuanPanel,
  Sidebar,
  TabelbasePanel,
  TopHeader,
  WorkshopPanel,
  type NavItemId,
} from "./components";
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
  const [panelAktif, setPanelAktif] = useState<NavItemId>("home");
  const [kataKunciPencarian, setKataKunciPencarian] = useState("");
  const pembukuanAktif = panelAktif === "explore";
  const tabelbaseAktif = panelAktif === "board";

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
        onNavigate={setPanelAktif}
      />
      <div className={styles.mainWrapper}>
        {!pembukuanAktif && !tabelbaseAktif && (
          <TopHeader
            nilaiPencarian={kataKunciPencarian}
            onPencarianChange={setKataKunciPencarian}
          />
        )}
        {tabelbaseAktif ? (
          <TabelbasePanel />
        ) : pembukuanAktif ? (
          <PembukuanPanel />
        ) : (
          <WorkshopPanel kataKunci={kataKunciPencarian} />
        )}
      </div>
    </>
  );
}
