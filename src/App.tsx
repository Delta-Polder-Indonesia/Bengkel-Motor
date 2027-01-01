import { useCallback, useEffect, useState } from "react";
import {
  ArsipPenjualanPanel,
  PembukuanPanel,
  Sidebar,
  TabelbasePanel,
  TopHeader,
  WorkshopPanel,
  type NavItemId,
} from "./components";
import {
  masterBarang,
  partMasterContoh,
  partOrderContoh,
  petakanStockKeBeranda,
  type BarangBeranda,
  type BerandaColumn,
  type Part,
  type PartOrder,
} from "./data";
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
  const [kataKunci, setKataKunci] = useState("");
  const [stockBarang, setStockBarang] = useState<Part[]>(() => [
    ...partMasterContoh,
  ]);
  const [partsOrderList, setPartsOrderList] = useState<PartOrder[]>(() => [
    ...partOrderContoh,
  ]);
  const [dataBeranda, setDataBeranda] = useState<BarangBeranda[]>(() => [
    ...masterBarang,
  ]);
  const [stockTopColumns, setStockTopColumns] = useState<BerandaColumn[] | null>(null);
  const [berandaColumns, setBerandaColumns] = useState<BerandaColumn[] | null>(null);
  const terbitkanStock = useCallback((parts: Part[], columns: BerandaColumn[]) => {
    setDataBeranda(petakanStockKeBeranda(parts, columns));
    setStockTopColumns(columns);
    setBerandaColumns(columns);
  }, []);
  const berandaAktif = panelAktif === "home";
  const pembukuanAktif = panelAktif === "explore";
  const tabelbaseAktif = panelAktif === "board";
  const tambahProdukAktif = panelAktif === "create";
  const panelTanpaHeaderAktif = tabelbaseAktif || tambahProdukAktif;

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
        {!berandaAktif && !pembukuanAktif && !panelTanpaHeaderAktif && (
          <TopHeader
            nilaiPencarian={kataKunci}
            onPencarianChange={setKataKunci}
          />
        )}
        {tabelbaseAktif ? (
          <ArsipPenjualanPanel />
        ) : tambahProdukAktif ? (
          <TabelbasePanel
            partsMaster={stockBarang}
            onPartsMasterChange={setStockBarang}
            partsOrderList={partsOrderList}
            onPartsOrderListChange={setPartsOrderList}
            stockTopColumns={stockTopColumns}
            onStockTopColumnsChange={setStockTopColumns}
            onStockPublished={terbitkanStock}
          />
        ) : pembukuanAktif ? (
          <PembukuanPanel />
        ) : (
          <WorkshopPanel
            kataKunci={kataKunci}
            onKataKunciChange={setKataKunci}
            barang={dataBeranda}
            columns={berandaColumns ?? undefined}
          />
        )}
      </div>
    </>
  );
}
