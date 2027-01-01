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
  KOLOM_BERANDA_AWAL,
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
  // Beranda adalah hasil tabel Stock Barang: nilai awalnya sudah dipetakan
  // dari master stok yang sama, bukan katalog terpisah.
  const [dataBeranda, setDataBeranda] = useState<BarangBeranda[]>(() =>
    petakanStockKeBeranda(partMasterContoh, KOLOM_BERANDA_AWAL),
  );
  const [berandaColumns, setBerandaColumns] = useState<BerandaColumn[]>(
    KOLOM_BERANDA_AWAL,
  );
  // Terapkan pada tab Stok Barang memanggil ini: terbitkan tabel atas ke Beranda.
  const terbitkanStock = useCallback((parts: Part[], columns: BerandaColumn[]) => {
    setDataBeranda(petakanStockKeBeranda(parts, columns));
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
            onStockPublished={terbitkanStock}
          />
        ) : pembukuanAktif ? (
          <PembukuanPanel />
        ) : (
          <WorkshopPanel
            kataKunci={kataKunci}
            onKataKunciChange={setKataKunci}
            barang={dataBeranda}
            columns={berandaColumns}
          />
        )}
      </div>
    </>
  );
}
