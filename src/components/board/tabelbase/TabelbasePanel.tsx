import {
  useCallback,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type {
  BerandaColumn,
  DraftSelStok,
  KolomAreaKerjaSimpanan,
  Part,
  PartOrder,
} from "../../../data";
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
