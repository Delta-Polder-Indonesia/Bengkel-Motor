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
  bacaSimpananStok,
  KOLOM_BERANDA_AWAL,
  partMasterContoh,
  partOrderContoh,
  petakanStockKeBeranda,
  tulisSimpananStok,
  type BarangBeranda,
  type BerandaColumn,
  type KolomAreaKerjaSimpanan,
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
  // Simpanan demo (memori browser) dibaca sekali saat aplikasi dimuat.
  const [simpananAwal] = useState(() => bacaSimpananStok());
  const [stockBarang, setStockBarang] = useState<Part[]>(() =>
    simpananAwal ? [...simpananAwal.parts] : [...partMasterContoh],
  );
  const [partsOrderList, setPartsOrderList] = useState<PartOrder[]>(() =>
    simpananAwal ? [...simpananAwal.orders] : [...partOrderContoh],
  );
  const [skemaAreaKerja, setSkemaAreaKerja] = useState<KolomAreaKerjaSimpanan[]>(
    () => simpananAwal?.skemaAreaKerja ?? [],
  );
  // Beranda adalah hasil tabel Stock Barang: nilai awalnya sudah dipetakan
  // dari master stok yang sama, bukan katalog terpisah. Bila ada simpanan,
  // Beranda memakai tampilan terakhir yang benar-benar diterbitkan.
  const [dataBeranda, setDataBeranda] = useState<BarangBeranda[]>(() => {
    const tersimpan = simpananAwal?.beranda;
    if (tersimpan && tersimpan.barang.length > 0) return tersimpan.barang;
    return petakanStockKeBeranda(
      simpananAwal?.parts ?? partMasterContoh,
      KOLOM_BERANDA_AWAL,
    );
  });
  const [berandaColumns, setBerandaColumns] = useState<BerandaColumn[]>(() => {
    const tersimpan = simpananAwal?.beranda;
    return tersimpan && tersimpan.columns.length > 0
      ? tersimpan.columns
      : KOLOM_BERANDA_AWAL;
  });
  // Terapkan pada tab Stok Barang memanggil ini: terbitkan tabel atas ke Beranda.
  const terbitkanStock = useCallback((parts: Part[], columns: BerandaColumn[]) => {
    setDataBeranda(petakanStockKeBeranda(parts, columns));
    setBerandaColumns(columns);
  }, []);
  // Simpan pada tab Stok Barang memanggil ini: tulis keadaan modul ke memori
  // browser tanpa menerbitkan apa pun ke Beranda.
  const simpanStok = useCallback(
    (state: {
      parts: Part[];
      orders: PartOrder[];
      skemaAreaKerja: KolomAreaKerjaSimpanan[];
    }) => {
      const hasil = tulisSimpananStok({
        parts: state.parts,
        orders: state.orders,
        skemaAreaKerja: state.skemaAreaKerja,
        beranda: { columns: berandaColumns, barang: dataBeranda },
      });
      if (!hasil) return false;
      setSkemaAreaKerja(state.skemaAreaKerja);
      return true;
    },
    [berandaColumns, dataBeranda],
  );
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
            onSimpanStok={simpanStok}
            skemaAwalAreaKerja={skemaAreaKerja}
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
