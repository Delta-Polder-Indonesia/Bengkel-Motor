import {
  useCallback,
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type {
  AbsensiShift,
  AntrianServis,
  BerandaColumn,
  DraftSelStok,
  KolomAreaKerjaSimpanan,
  MekanikBengkel,
  NotaKasir,
  Part,
  PartOrder,
  PengaturanSistem,
  TabelbaseTabId,
} from "../../../data";
import { menuConfig, PENGATURAN_AWAL } from "../../../data";
import { MekanikPanel } from "./mekanik/MekanikPanel";
import { ServisPanel } from "./servis/ServisPanel";
import { SistemPanel } from "./sistem/SistemPanel";
import { TransaksiPanel } from "./transaksi/TransaksiPanel";
import { TabelbaseModal } from "./TabelbaseModal";
import { TabelbaseToast } from "./TabelbaseToast";
import { TabelbaseWorkspace } from "./TabelbaseWorkspace";
import { buildTabelbaseModels } from "./tabelbase.models";
import { useTabelbasePanel } from "./useTabelbasePanel";
import type { RestockColumnSnapshot } from "./tabelbase.types";
import styles from "./TabelbasePanel.module.css";

interface TabelbasePanelProps {
  partsMaster?: Part[];
  onPartsMasterChange?: Dispatch<SetStateAction<Part[]>>;
  partsOrderList?: PartOrder[];
  onPartsOrderListChange?: Dispatch<SetStateAction<PartOrder[]>>;
  /** Dipanggil tombol Terapkan: tabel atas diterbitkan ke Beranda. */
  onStockPublished?: (parts: Part[], columns: BerandaColumn[]) => void;
  /** Dipanggil tombol Simpan: keadaan modul disimpan di memori browser. */
  onSimpanStok?: (state: {
    parts: Part[];
    orders: PartOrder[];
    skemaAreaKerja: KolomAreaKerjaSimpanan[];
  }) => boolean;
  /** Skema kolom area kerja; disimpan di App agar bertahan saat pindah menu. */
  skemaAreaKerja?: KolomAreaKerjaSimpanan[];
  onSkemaAreaKerjaChange?: (skema: KolomAreaKerjaSimpanan[]) => void;
  /** Draft sel area kerja; disimpan di App agar bertahan saat pindah menu. */
  draftSel?: Record<string, DraftSelStok>;
  onDraftSelChange?: (next: Record<string, DraftSelStok>) => void;
  /** Batal: sinkronkan tabel atas dengan data yang ada di Beranda. */
  onBatalKeBeranda?: () => number;
  /** Daftar mekanik aktif/cuti yang dipakai tab Mekanik dan dropdown Kasir. */
  mekanikList?: MekanikBengkel[];
  /** Absensi dan shift harian mekanik. */
  absensiShift?: AbsensiShift[];
  /** Riwayat nota lunas untuk menghitung komisi servis. */
  catatanNota?: NotaKasir[];
  /** Menyimpan daftar mekanik dan absensi ke memori browser. */
  onSimpanMekanik?: (
    mekanik: MekanikBengkel[],
    absensi: AbsensiShift[],
  ) => void;
  /** Antrian servis dari modul Servis (bengkel.servis.v1). */
  antrianServis?: AntrianServis[];
  /** Menyimpan antrian servis ke memori browser. */
  onSimpanServis?: (antrian: AntrianServis[]) => void;
  /** Kirim antrian Selesai ke Kasir: hanya mekanik dan biaya jasa. */
  onKirimServisKeKasir?: (antrian: AntrianServis) => void;
  /** Profil bengkel dan ukuran kertas nota (bengkel.sistem.v1). */
  pengaturanSistem?: PengaturanSistem;
  onSimpanSistem?: (pengaturan: PengaturanSistem) => void;
  /** Reset seluruh data demo di memori browser. */
  onResetData?: () => void;
  /**
   * Permintaan membuka main tab tertentu dari panel lain, misalnya tombol
   * Buka Tab Servis di Notifikasi. Token membuat permintaan yang sama bisa
   * dikirim berulang kali.
   */
  permintaanTab?: { tab: TabelbaseTabId; token: number } | null;
  /** Dipanggil setelah permintaan tab dipakai supaya tidak diulang. */
  onPermintaanTabDipakai?: () => void;
}

/** TabelbasePanel existing untuk nav Tambah Produk. */
export function TabelbasePanel({
  partsMaster: controlledPartsMaster,
  onPartsMasterChange,
  partsOrderList: controlledPartsOrderList,
  onPartsOrderListChange,
  onStockPublished,
  onSimpanStok,
  skemaAreaKerja = [],
  onSkemaAreaKerjaChange,
  draftSel,
  onDraftSelChange,
  onBatalKeBeranda,
  mekanikList = [],
  absensiShift = [],
  catatanNota = [],
  onSimpanMekanik,
  antrianServis = [],
  onSimpanServis,
  onKirimServisKeKasir,
  pengaturanSistem = PENGATURAN_AWAL,
  onSimpanSistem,
  onResetData,
  permintaanTab = null,
  onPermintaanTabDipakai,
}: TabelbasePanelProps = {}) {
  const panel = useTabelbasePanel({
    partsMaster: controlledPartsMaster,
    onPartsMasterChange,
    partsOrderList: controlledPartsOrderList,
    onPartsOrderListChange,
    onTerbitkanBeranda: onStockPublished,
    draftSel,
    onDraftSelChange,
  });
  const [applyRevision, setApplyRevision] = useState(0);

  // Permintaan dari panel lain (misalnya Notifikasi) membuka main tab Servis.
  useEffect(() => {
    if (!permintaanTab) return;
    panel.setActiveMain(permintaanTab.tab);
    panel.setActiveSide(menuConfig[permintaanTab.tab].sideItems[0]);
    onPermintaanTabDipakai?.();
    // Token sengaja menjadi pemicu agar permintaan berulang tetap dijalankan.
  }, [permintaanTab?.token]);
  // Skema kolom area kerja dimiliki App supaya tidak hilang saat pindah menu.
  const appliedRestockColumns: RestockColumnSnapshot[] = skemaAreaKerja;

  const ubahRestockColumns = useCallback(
    (columns: RestockColumnSnapshot[]) => {
      onSkemaAreaKerjaChange?.(columns.map((column) => ({ ...column })));
    },
    [onSkemaAreaKerjaChange],
  );

  /** Snapshot skema area kerja terbaru (kolom tambahan ikut ke Beranda). */
  const simpanSkemaAreaKerja = (): RestockColumnSnapshot[] =>
    appliedRestockColumns.map((column) => ({ ...column }));

  // Edit sel yang dipulihkan saat panel dibuka kembali setelah pindah menu.
  const restoredCellEdits: Record<string, string> = Object.fromEntries(
    Object.entries(draftSel ?? {}).map(([key, change]) => [key, change.value]),
  );

  const handleAddBottom = () => {
    if (panel.activeMain !== "stok") {
      panel.tambahKeBawah();
      return;
    }
    // Tambah Stok: seluruh edit dan baris baru di area kerja bawah masuk ke
    // tabel atas. Beranda sengaja belum berubah sampai Terapkan ditekan.
    simpanSkemaAreaKerja();
    const diterapkan = panel.tambahKeBawah();
    if (!diterapkan) return;
    // Revisi apply menandai draft baris kosong sudah dikonsumsi area kerja.
    setApplyRevision((revision) => revision + 1);
  };

  const handleApply = () => {
    if (panel.activeMain !== "stok") {
      panel.terapkan();
      return;
    }
    // Terapkan: hanya menerbitkan tabel atas (hasil review) ke Beranda.
    // Draft area kerja tidak ikut; alurnya Tambah Stok lebih dulu.
    panel.terapkan(simpanSkemaAreaKerja());
  };

  const handleSave = () => {
    if (panel.activeMain !== "stok") {
      panel.showToast("Simpan data Stok Barang tersedia di tab STOK BARANG.");
      return;
    }
    const skema = simpanSkemaAreaKerja();
    // Nilai sel dibekukan ke baris draft; belum naik ke tabel atas dan belum
    // diterbitkan ke Beranda.
    const hasil = panel.bekukanDraftAreaKerja();
    setApplyRevision((revision) => revision + 1);
    const tersimpan = onSimpanStok?.({
      parts: panel.partsMaster,
      orders: hasil.orders,
      skemaAreaKerja: skema,
    });
    panel.showToast(
      tersimpan
        ? `Disimpan di memori browser: ${hasil.orders.length} baris area kerja dan ${panel.partsMaster.length} barang tabel atas${hasil.dibuang > 0 ? `; ${hasil.dibuang} baris kosong tidak valid dibuang` : ""}. Belum diterbitkan ke Beranda.`
        : "Gagal menyimpan: memori browser tidak tersedia.",
    );
  };

  const handleCancel = () => {
    if (panel.activeMain !== "stok") {
      panel.batalSeleksi();
      return;
    }
    // Batal: hapus draft yang belum diterapkan, lalu tabel atas disinkronkan
    // kembali dengan data yang sekarang tampil di Beranda.
    panel.bersihkanDraftAreaKerja();
    setApplyRevision((revision) => revision + 1);
    const jumlah = onBatalKeBeranda?.() ?? 0;
    panel.showToast(
      `Batal: draft area kerja dihapus dan tabel atas disinkronkan dengan Beranda (${jumlah} barang).`,
    );
  };

  const models = buildTabelbaseModels({
    activeMain: panel.activeMain,
    filteredMechanics: panel.filteredMechanics,
    filteredParts: panel.filteredParts,
    partsMaster: panel.partsMaster,
    filteredServices: panel.filteredServices,
    mechanicsAssigned: panel.mechanicsAssigned,
    partsOrderList: panel.partsOrderList,
    serviceHistory: panel.serviceHistory,
    selectedTopId: panel.selectedTopId,
    selectedBottomId: panel.selectedBottomId,
    onSelectTop: panel.activeMain === "stok" ? panel.cloneStockRow : panel.selectTop,
    onSelectBottom: panel.selectBottom,
    onEditMechanic: panel.editMechanic,
    onToggleMechanicStatus: panel.toggleMechanicStatus,
    onDeleteBottom: panel.hapusBarisBawah,
    onFinishService: panel.selesaikanServis,
    onPrint: panel.cetakNota,
    stockExtraColumns: (appliedRestockColumns ?? []).filter(
      (kolom) => kolom.sourceIndex === null,
    ),
  });

  const primaryLabel = panel.activeMain === "mekanik" ? "Cari Mekanik" : panel.activeMain === "stok" ? "Cari Barang" : "Cari Data";
  const addBottomLabel = panel.activeMain === "mekanik" ? "Tugaskan ke Pit" : panel.activeMain === "stok" ? "Tambah Stok" : "Tambah";
  const manualLabel = panel.activeMain === "mekanik" ? "Daftar Mekanik Baru" : panel.activeMain === "stok" ? "collom baru" : "Tambah Manual";
  // Jumlah draft yang belum masuk tabel atas ditampilkan agar terlihat bahwa
  // Terapkan akan membawanya serta ke Beranda.
  const applyLabel = panel.activeMain === "stok" && panel.partsOrderList.length > 0
    ? `Terapkan (${panel.partsOrderList.length} draft)`
    : "Terapkan";

  return (
    <main className={styles.tabelbasePage} aria-label="Tabelbase bengkel">
      {panel.activeMain === "mekanik" ? (
        <MekanikPanel
          daftar={mekanikList}
          absensi={absensiShift}
          nota={catatanNota}
          activeSide={panel.activeSide}
          config={panel.config}
          onSelectMain={panel.pilihMainTab}
          onSelectSide={panel.pilihSide}
          onSimpan={(mekanik, absensi) => onSimpanMekanik?.(mekanik, absensi)}
          onToast={panel.showToast}
        />
      ) : panel.activeMain === "servis" ? (
        <ServisPanel
          antrian={antrianServis}
          mekanik={mekanikList}
          activeSide={panel.activeSide}
          config={panel.config}
          onSelectMain={panel.pilihMainTab}
          onSelectSide={panel.pilihSide}
          onSimpan={(antrian) => onSimpanServis?.(antrian)}
          onKirimKeKasir={(antrian) => onKirimServisKeKasir?.(antrian)}
          onToast={panel.showToast}
        />
      ) : panel.activeMain === "transaksi" ? (
        <TransaksiPanel
          nota={catatanNota}
          activeSide={panel.activeSide}
          config={panel.config}
          onSelectMain={panel.pilihMainTab}
          onSelectSide={panel.pilihSide}
          onToast={panel.showToast}
        />
      ) : panel.activeMain === "sistem" ? (
        <SistemPanel
          pengaturan={pengaturanSistem}
          onSimpan={(pengaturan) => onSimpanSistem?.(pengaturan)}
          onResetData={() => onResetData?.()}
          activeSide={panel.activeSide}
          config={panel.config}
          onSelectMain={panel.pilihMainTab}
          onSelectSide={panel.pilihSide}
          onToast={panel.showToast}
        />
      ) : (
      <TabelbaseWorkspace
        activeMain={panel.activeMain}
        activeSide={panel.activeSide}
        activeSub={panel.activeSub}
        filterValue={panel.filterValue}
        config={panel.config}
        models={models}
        primaryLabel={primaryLabel}
        addBottomLabel={addBottomLabel}
        manualLabel={manualLabel}
        onSelectMain={panel.pilihMainTab}
        onSelectSide={panel.pilihSide}
        onSelectSub={panel.pilihSub}
        onSelectFilter={panel.pilihFilter}
        onSearch={panel.openSearch}
        onAddBottom={handleAddBottom}
        onDeleteSelected={panel.hapusTerpilih}
        onOpenManual={panel.openManualForm}
        onAddRow={panel.tambahBarisBaru}
        onSave={handleSave}
        onCancel={handleCancel}
        onApply={handleApply}
        applyLabel={applyLabel}
        appliedRestockColumns={appliedRestockColumns.length > 0 ? appliedRestockColumns : undefined}
        restoredCellEdits={restoredCellEdits}
        onRestockCellChange={panel.ubahRestockCell}
        onRestockColumnsChange={ubahRestockColumns}
        onRestockColumnDelete={panel.hapusKolomRestock}
        onRestockRowDelete={panel.hapusBarisBawah}
        restockApplyRevision={applyRevision}
      />
      )}

      {panel.modal && (
        <TabelbaseModal
          modal={panel.modal}
          firstInputRef={panel.firstInputRef}
          mechanicsMaster={panel.mechanicsMaster}
          partsMaster={panel.partsMaster}
          serviceQueue={panel.serviceQueue}
          query={panel.query}
          onClose={panel.closeModal}
          onSubmit={panel.simpanModal}
        />
      )}
      <TabelbaseToast toast={panel.toast} />
    </main>
  );
}
