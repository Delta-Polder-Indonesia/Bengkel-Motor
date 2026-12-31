import {
  useCallback,
  useEffect,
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
import { applyBottomColumnDraft, DEFAULT_STOCK_TOP_COLUMNS } from "./stockColumns";
import styles from "./TabelbasePanel.module.css";

interface TabelbasePanelProps {
  partsMaster?: Part[];
  onPartsMasterChange?: Dispatch<SetStateAction<Part[]>>;
  partsOrderList?: PartOrder[];
  onPartsOrderListChange?: Dispatch<SetStateAction<PartOrder[]>>;
  stockTopColumns?: BerandaColumn[] | null;
  onStockTopColumnsChange?: Dispatch<SetStateAction<BerandaColumn[] | null>>;
  onStockPublished?: (parts: Part[], columns: BerandaColumn[]) => void;
}

/** TabelbasePanel existing untuk nav Tambah Produk. */
export function TabelbasePanel({
  partsMaster: controlledPartsMaster,
  onPartsMasterChange,
  partsOrderList: controlledPartsOrderList,
  onPartsOrderListChange,
  stockTopColumns: controlledStockTopColumns,
  onStockTopColumnsChange,
  onStockPublished,
}: TabelbasePanelProps = {}) {
  const panel = useTabelbasePanel({
    partsMaster: controlledPartsMaster,
    onPartsMasterChange,
    partsOrderList: controlledPartsOrderList,
    onPartsOrderListChange,
  });
  // Skema yang sudah di-push. Draft struktur kolom disimpan terpisah di ref.
  const [localStockTopColumns, setLocalStockTopColumns] = useState<BerandaColumn[] | null>(null);
  const stockTopColumns = controlledStockTopColumns ?? localStockTopColumns;
  const setStockTopColumns = onStockTopColumnsChange ?? setLocalStockTopColumns;
  const stockColumnDraftRef = useRef<RestockColumnSnapshot[] | null>(null);
  const [applyRevision, setApplyRevision] = useState(0);
  const publishStockRef = useRef(false);

  const ubahRestockColumns = useCallback((columns: RestockColumnSnapshot[]) => {
    stockColumnDraftRef.current = columns.map((column) => ({ ...column }));
  }, []);

  const terapkanColumnDraft = () => {
    const columns = stockColumnDraftRef.current;
    if (!columns) return;
    const currentColumns = stockTopColumns ?? DEFAULT_STOCK_TOP_COLUMNS;
    const nextColumns = applyBottomColumnDraft(currentColumns, columns).map((column) => ({
      id: column.id,
      title: column.title,
      sourceIndex: column.sourceIndex,
    }));
    setStockTopColumns(nextColumns);
  };

  const handleAddBottom = () => {
    if (panel.activeMain === "stok") terapkanColumnDraft();
    panel.tambahKeBawah();
  };

  const handleApply = () => {
    if (panel.activeMain === "stok") terapkanColumnDraft();
    const applied = panel.terapkan();
    if (panel.activeMain === "stok" && applied) {
      publishStockRef.current = true;
      setApplyRevision((revision) => revision + 1);
    }
  };

  const baseModels = buildTabelbaseModels({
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
  });

  const topColumns = stockTopColumns ?? DEFAULT_STOCK_TOP_COLUMNS;

  useEffect(() => {
    if (!publishStockRef.current) return;
    publishStockRef.current = false;
    onStockPublished?.(panel.partsMaster, topColumns);
  }, [applyRevision, onStockPublished, panel.partsMaster, topColumns]);

  const models = panel.activeMain === "stok" ? {
    ...baseModels,
    top: {
      ...baseModels.top,
      columns: topColumns.map((column) => column.title),
      rows: baseModels.top.rows.map((row) => ({
        ...row,
        cells: topColumns.map((column) =>
          column.sourceIndex === null
            ? row.extraCells?.[column.id] ?? null
            : row.cells[column.sourceIndex] ?? null,
        ),
      })),
    },
  } : baseModels;

  const primaryLabel = panel.activeMain === "mekanik" ? "Cari Mekanik" : panel.activeMain === "stok" ? "Cari Barang" : "Cari Data";
  const addBottomLabel = panel.activeMain === "mekanik" ? "Tugaskan ke Pit" : panel.activeMain === "stok" ? "Tambah Stok" : "Tambah";
  const manualLabel = panel.activeMain === "mekanik" ? "Daftar Mekanik Baru" : panel.activeMain === "stok" ? "collom baru" : "Tambah Manual";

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
        onSave={() => panel.showToast("Perubahan disimpan sementara di state panel.")}
        onCancel={panel.batalSeleksi}
        onApply={handleApply}
        appliedRestockColumns={stockTopColumns ?? undefined}
        restockTopColumns={panel.activeMain === "stok" ? topColumns : undefined}
        onRestockCellChange={panel.ubahRestockCell}
        onRestockColumnsChange={ubahRestockColumns}
        onRestockColumnDelete={panel.hapusKolomRestock}
        onRestockRowDelete={panel.hapusBarisBawah}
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
