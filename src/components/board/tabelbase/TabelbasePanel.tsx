import {
  useCallback,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { BerandaColumn, Part, PartOrder } from "../../../data";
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
}

/** TabelbasePanel existing untuk nav Tambah Produk. */
export function TabelbasePanel({
  partsMaster: controlledPartsMaster,
  onPartsMasterChange,
  partsOrderList: controlledPartsOrderList,
  onPartsOrderListChange,
  onStockPublished,
}: TabelbasePanelProps = {}) {
  const panel = useTabelbasePanel({
    partsMaster: controlledPartsMaster,
    onPartsMasterChange,
    partsOrderList: controlledPartsOrderList,
    onPartsOrderListChange,
    onTerbitkanBeranda: onStockPublished,
  });
  // Skema area kerja yang sudah di-push ke tabel atas. Draft skema terbaru
  // disimpan di ref agar aksi baca nilai terbaru tanpa render tambahan.
  const [appliedRestockColumns, setAppliedRestockColumns] = useState<
    RestockColumnSnapshot[] | null
  >(null);
  const stockColumnDraftRef = useRef<RestockColumnSnapshot[] | null>(null);
  const [applyRevision, setApplyRevision] = useState(0);

  const ubahRestockColumns = useCallback((columns: RestockColumnSnapshot[]) => {
    stockColumnDraftRef.current = columns.map((column) => ({ ...column }));
  }, []);

  /** Simpan skema area kerja; kolom tambahan pengguna ikut terbawa ke Beranda. */
  const simpanSkemaAreaKerja = (): RestockColumnSnapshot[] => {
    const draft = stockColumnDraftRef.current;
    if (!draft) return appliedRestockColumns ?? [];
    const snapshot = draft.map((column) => ({ ...column }));
    setAppliedRestockColumns(snapshot);
    return snapshot;
  };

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
    // Terapkan: draft yang belum masuk tabel atas ikut dibawa, lalu seluruh
    // tabel atas diterbitkan ke halaman Beranda.
    const hasil = panel.terapkan(simpanSkemaAreaKerja());
    if (hasil.draftDikonsumsi > 0) {
      // Draft sudah dikonsumsi; bersihkan sisa edit baris kosong di area kerja.
      setApplyRevision((revision) => revision + 1);
    }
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
        onSave={() => panel.showToast("Perubahan tersimpan di tabel atas; tekan Terapkan untuk mengirim ke Beranda.")}
        onCancel={panel.batalSeleksi}
        onApply={handleApply}
        applyLabel={applyLabel}
        appliedRestockColumns={appliedRestockColumns ?? undefined}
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
