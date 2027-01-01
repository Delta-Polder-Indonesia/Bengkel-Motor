import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArsipPenjualanPanel,
  KasirPanel,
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
  mekanikMasterContoh,
  partMasterContoh,
  partOrderContoh,
  petakanStockKeBeranda,
  tulisSimpananStok,
  type BarangBeranda,
  type BerandaColumn,
  type DraftSelStok,
  type KolomAreaKerjaSimpanan,
  cekStok,
  itemKasirDariBeranda,
  kurangiStok,
  petaStokBeranda,
  type HasilTambahKasir,
  type ItemKasir,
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
  // Baris tagihan kasir dimiliki App: klik nama barang di Beranda langsung
  // menambahkannya, walau halaman Kasir sedang tidak dibuka.
  const [keranjangKasir, setKeranjangKasir] = useState<ItemKasir[]>([]);
  // Draft edit sel area kerja disimpan di App agar tidak hilang saat pindah menu.
  const [draftSel, setDraftSel] = useState<Record<string, DraftSelStok>>({});
  // Keadaan terakhir yang benar-benar diterbitkan, dipakai tombol Batal.
  const [partsTerbit, setPartsTerbit] = useState<Part[]>(() =>
    simpananAwal ? [...simpananAwal.partsTerbit] : [...partMasterContoh],
  );
  const [skemaTerbit, setSkemaTerbit] = useState<KolomAreaKerjaSimpanan[]>(
    () => simpananAwal?.skemaTerbit ?? [],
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
  // Stok aktif yang dilihat kasir = stok pada tabel Beranda.
  const stokBeranda = useMemo(() => petaStokBeranda(dataBeranda), [dataBeranda]);

  // Klik nama barang pada tabel Beranda menambahkan barang ke tagihan kasir.
  // Validasi stok dilakukan di sini karena App pemilik data stok.
  const tambahKeKasir = useCallback(
    (barang: BarangBeranda): HasilTambahKasir => {
      const sudahDiKeranjang =
        keranjangKasir.find((item) => item.kode === barang.kode)?.qty ?? 0;
      const cek = cekStok({
        nama: barang.nama,
        qtyDiminta: sudahDiKeranjang + 1,
        stokTersedia: stokBeranda[barang.kode],
      });
      if (!cek.boleh) {
        return {
          berhasil: false,
          pesan: cek.pesan ?? `Stok ${barang.nama} tidak mencukupi.`,
        };
      }
      setKeranjangKasir((lama) => {
        const posisi = lama.findIndex((item) => item.kode === barang.kode);
        if (posisi >= 0) {
          return lama.map((item, indeks) =>
            indeks === posisi ? { ...item, qty: item.qty + 1 } : item,
          );
        }
        return [...lama, itemKasirDariBeranda(barang)];
      });
      return {
        berhasil: true,
        pesan: `${barang.nama} masuk ke tabel Kasir.`,
      };
    },
    [keranjangKasir, stokBeranda],
  );

  /**
   * Potong stok setelah BAYAR berhasil. Ini satu-satunya tempat stok kasir
   * berkurang: master tabel atas, tampilan Beranda, dan simpanan browser
   * diperbarui bersamaan supaya reload tidak memotong dua kali.
   */
  const potongStokKasir = useCallback(
    (keranjang: ItemKasir[]) => {
      if (keranjang.length === 0) return;
      const partsBaru = kurangiStok(stockBarang, keranjang);
      const barangBaru = petakanStockKeBeranda(partsBaru, berandaColumns);
      setStockBarang(partsBaru);
      setDataBeranda(barangBaru);
      // Keadaan terbit ikut turun agar tombol Batal di Tabelbase tidak
      // menghidupkan kembali stok yang sudah terjual.
      setPartsTerbit(partsBaru.map((part) => ({ ...part })));
      tulisSimpananStok({
        parts: partsBaru,
        orders: partsOrderList,
        skemaAreaKerja,
        partsTerbit: partsBaru,
        skemaTerbit,
        beranda: { columns: berandaColumns, barang: barangBaru },
      });
    },
    [
      berandaColumns,
      partsOrderList,
      skemaAreaKerja,
      skemaTerbit,
      stockBarang,
    ],
  );

  // Terapkan pada tab Stok Barang memanggil ini: terbitkan tabel atas ke Beranda.
  const terbitkanStock = useCallback((parts: Part[], columns: BerandaColumn[]) => {
    setDataBeranda(petakanStockKeBeranda(parts, columns));
    setBerandaColumns(columns);
    // Simpan keadaan terbit untuk tombol Batal.
    setPartsTerbit(parts.map((part) => ({ ...part })));
    setSkemaTerbit(skemaAreaKerja.map((kolom) => ({ ...kolom })));
  }, [skemaAreaKerja]);

  // Batal: buang perubahan yang belum diterbitkan dan sinkronkan tabel atas
  // dengan data yang sekarang tampil di Beranda.
  const batalKeBeranda = useCallback(() => {
    const parts = partsTerbit.map((part) => ({ ...part }));
    setStockBarang(parts);
    setPartsOrderList([]);
    setDraftSel({});
    setSkemaAreaKerja(skemaTerbit);
    // Simpanan browser diselaraskan dengan tampilan hasil reset supaya reload
    // tidak memunculkan kembali draft yang sudah dibatalkan.
    if (bacaSimpananStok()) {
      tulisSimpananStok({
        parts,
        orders: [],
        skemaAreaKerja: skemaTerbit,
        partsTerbit,
        skemaTerbit,
        beranda: { columns: berandaColumns, barang: dataBeranda },
      });
    }
    return parts.length;
  }, [berandaColumns, dataBeranda, partsTerbit, skemaTerbit]);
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
        partsTerbit,
        skemaTerbit,
        beranda: { columns: berandaColumns, barang: dataBeranda },
      });
      if (!hasil) return false;
      setSkemaAreaKerja(state.skemaAreaKerja);
      return true;
    },
    [berandaColumns, dataBeranda, partsTerbit, skemaTerbit],
  );
  const berandaAktif = panelAktif === "home";
  const kasirAktif = panelAktif === "kasir";
  const pembukuanAktif = panelAktif === "explore";
  const tabelbaseAktif = panelAktif === "board";
  const tambahProdukAktif = panelAktif === "create";
  const panelTanpaHeaderAktif = tabelbaseAktif || tambahProdukAktif || kasirAktif;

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
        jumlahKasir={keranjangKasir.length}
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
        {kasirAktif ? (
          <KasirPanel
            keranjang={keranjangKasir}
            onKeranjangChange={setKeranjangKasir}
            kolomBeranda={berandaColumns}
            stokBeranda={stokBeranda}
            onBayarSukses={potongStokKasir}
            daftarMekanik={mekanikMasterContoh.map((mekanik) => mekanik.name)}
          />
        ) : tabelbaseAktif ? (
          <ArsipPenjualanPanel />
        ) : tambahProdukAktif ? (
          <TabelbasePanel
            partsMaster={stockBarang}
            onPartsMasterChange={setStockBarang}
            partsOrderList={partsOrderList}
            onPartsOrderListChange={setPartsOrderList}
            onStockPublished={terbitkanStock}
            onSimpanStok={simpanStok}
            skemaAreaKerja={skemaAreaKerja}
            onSkemaAreaKerjaChange={setSkemaAreaKerja}
            draftSel={draftSel}
            onDraftSelChange={setDraftSel}
            onBatalKeBeranda={batalKeBeranda}
          />
        ) : pembukuanAktif ? (
          <PembukuanPanel />
        ) : (
          <WorkshopPanel
            kataKunci={kataKunci}
            onKataKunciChange={setKataKunci}
            barang={dataBeranda}
            columns={berandaColumns}
            onTambahKeKasir={tambahKeKasir}
            jumlahKasir={keranjangKasir.length}
          />
        )}
      </div>
    </>
  );
}
