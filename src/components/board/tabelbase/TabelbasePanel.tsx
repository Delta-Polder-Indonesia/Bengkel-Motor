import { TabelbaseModal } from "./TabelbaseModal";
import { TabelbaseToast } from "./TabelbaseToast";
import { TabelbaseWorkspace } from "./TabelbaseWorkspace";
import { buildTabelbaseModels } from "./tabelbase.models";
import { useTabelbasePanel } from "./useTabelbasePanel";
import styles from "./TabelbasePanel.module.css";

/** TabelbasePanel existing untuk nav Tambah Produk. */
export function TabelbasePanel() {
  const panel = useTabelbasePanel();
  const models = buildTabelbaseModels({
    activeMain: panel.activeMain,
    filteredMechanics: panel.filteredMechanics,
    filteredParts: panel.filteredParts,
    filteredServices: panel.filteredServices,
    mechanicsAssigned: panel.mechanicsAssigned,
    partsOrderList: panel.partsOrderList,
    serviceHistory: panel.serviceHistory,
    selectedTopId: panel.selectedTopId,
    selectedBottomId: panel.selectedBottomId,
    onSelectTop: panel.selectTop,
    onSelectBottom: panel.selectBottom,
    onEditMechanic: panel.editMechanic,
    onQuickAddStock: panel.quickAddStock,
    onToggleMechanicStatus: panel.toggleMechanicStatus,
    onDeleteBottom: panel.hapusBarisBawah,
    onRestock: panel.konfirmasiRestock,
    onFinishService: panel.selesaikanServis,
    onPrint: panel.cetakNota,
  });

  const primaryLabel = panel.activeMain === "mekanik" ? "Cari Mekanik" : panel.activeMain === "stok" ? "Cari Barang" : "Cari Data";
  const addBottomLabel = panel.activeMain === "mekanik" ? "Tugaskan ke Pit" : panel.activeMain === "stok" ? "Tambah Stok" : "Tambah";
  const manualLabel = panel.activeMain === "mekanik" ? "Daftar Mekanik Baru" : panel.activeMain === "stok" ? "Input Barang Baru" : "Tambah Manual";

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
        onAddBottom={panel.tambahKeBawah}
        onDeleteSelected={panel.hapusTerpilih}
        onOpenManual={panel.openManualForm}
        onSave={() => panel.showToast("Perubahan disimpan sementara di state panel.")}
        onCancel={panel.batalSeleksi}
        onApply={panel.terapkan}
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
