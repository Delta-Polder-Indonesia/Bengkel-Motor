import { useRef } from "react";
import {
  MechanicIcon,
  ServiceMotorIcon,
  StockBoxIcon,
  SystemMonitorIcon,
  TransactionIcon,
} from "../../icons";
import type { TabelbaseMenuConfig, TabelbaseTabId } from "../../../data";
import { TabelbaseDataTable, type TabelbaseDataTableHandle } from "./TabelbaseDataTable";
import buttonStyles from "./TabelbaseButtons.module.css";
import formStyles from "./TabelbaseForms.module.css";
import styles from "./TabelbaseWorkspace.module.css";
import type {
  RestockCellChange,
  RestockColumnSnapshot,
  TabelbaseModels,
} from "./tabelbase.types";

const MAIN_TABS = [
  { id: "mekanik" as const, label: "MEKANIK", Icon: MechanicIcon },
  { id: "servis" as const, label: "SERVIS", Icon: ServiceMotorIcon },
  { id: "transaksi" as const, label: "TRANSAKSI", Icon: TransactionIcon },
  { id: "stok" as const, label: "STOK BARANG", Icon: StockBoxIcon },
  { id: "sistem" as const, label: "SISTEM", Icon: SystemMonitorIcon },
];

interface TabelbaseWorkspaceProps {
  activeMain: TabelbaseTabId;
  activeSide: string;
  activeSub: string;
  filterValue: string;
  config: TabelbaseMenuConfig;
  models: TabelbaseModels;
  primaryLabel: string;
  addBottomLabel: string;
  manualLabel: string;
  onSelectMain: (id: TabelbaseTabId) => void;
  onSelectSide: (item: string) => void;
  onSelectSub: (item: string) => void;
  onSelectFilter: (value: string) => void;
  onSearch: () => void;
  onAddBottom: () => void;
  onDeleteSelected: () => void;
  onOpenManual: () => void;
  onAddRow: () => void;
  onSave: () => void;
  onCancel: () => void;
  onApply: () => void;
  /** Label tombol Terapkan; menampilkan jumlah draft yang menunggu. */
  applyLabel?: string;
  appliedRestockColumns?: RestockColumnSnapshot[];
  onRestockCellChange: (change: RestockCellChange) => void;
  onRestockColumnsChange: (columns: RestockColumnSnapshot[]) => void;
  onRestockColumnDelete: (columnId: string) => void;
  onRestockRowDelete: (rowKey: string) => void;
  restockApplyRevision?: number;
  restoredCellEdits?: Record<string, string>;
}

/** Navigasi, sidebar, sub-tab, dua tabel, dan kontrol Tabelbase. */
export function TabelbaseWorkspace({
  activeMain,
  activeSide,
  activeSub,
  filterValue,
  config,
  models,
  primaryLabel,
  addBottomLabel,
  manualLabel,
  onSelectMain,
  onSelectSide,
  onSelectSub,
  onSelectFilter,
  onSearch,
  onAddBottom,
  onDeleteSelected,
  onOpenManual,
  onAddRow,
  onSave,
  onCancel,
  onApply,
  applyLabel = "Terapkan",
  appliedRestockColumns,
  onRestockCellChange,
  onRestockColumnsChange,
  onRestockColumnDelete,
  onRestockRowDelete,
  restockApplyRevision,
  restoredCellEdits,
}: TabelbaseWorkspaceProps) {
  const bottomTableRef = useRef<TabelbaseDataTableHandle>(null);
  const handleOpenManual = () => {
    if (activeMain === "stok") {
      onAddRow();
      return;
    }
    onOpenManual();
  };

  return (
    <div className={styles.nvrWindow}>
      <nav className={styles.mainNav} aria-label="Navigasi Tabelbase">
        {MAIN_TABS.map((tab) => {
          const Icon = tab.Icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`${styles.mainTab} ${activeMain === tab.id ? styles.mainTabActive : ""}`}
              aria-pressed={activeMain === tab.id}
              onClick={() => onSelectMain(tab.id)}
            >
              <Icon />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
      <div className={styles.workspace}>
        <aside className={styles.sidebar} aria-label="Menu Tabelbase">
          {config.sideItems.map((item) => (
            <button
              key={item}
              type="button"
              className={`${styles.sideItem} ${activeSide === item ? styles.sideItemActive : ""}`}
              aria-pressed={activeSide === item}
              onClick={() => onSelectSide(item)}
            >
              {item}
            </button>
          ))}
        </aside>
        <section className={styles.contentArea} aria-label="Konten Tabelbase">
          <div className={styles.innerFrame}>
            <div className={styles.subTabs} role="tablist" aria-label="Sub-tab Tabelbase">
              {config.subTabs.map((subTab) => (
                <button
                  key={subTab}
                  type="button"
                  role="tab"
                  aria-selected={activeSub === subTab}
                  className={`${styles.subTab} ${activeSub === subTab ? styles.subTabActive : ""}`}
                  onClick={() => onSelectSub(subTab)}
                >
                  {subTab}
                </button>
              ))}
            </div>

            <TabelbaseDataTable
              model={models.top}
              isTop
              restockMode={activeMain === "stok"}
            />

            <div className={styles.midControls}>
              <div className={buttonStyles.btnGroupLeft}>
                <button type="button" className={buttonStyles.dvrBtn} onClick={onSearch}>
                  {primaryLabel}
                </button>
                <button type="button" className={buttonStyles.dvrBtn} onClick={onAddBottom}>
                  {addBottomLabel}
                </button>
              </div>
              <label className={formStyles.filterBox}>
                <span>Display Filter</span>
                <select className={`${formStyles.dvrSelect} ${formStyles.filterSelectInput}`} value={filterValue} onChange={(event) => onSelectFilter(event.target.value)} aria-label="Filter data">
                  {config.filters.map((filter) => (
                    <option key={filter.val} value={filter.val}>{filter.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className={styles.sectionDivider}>{config.bottomTitle}</div>
            <TabelbaseDataTable
              ref={bottomTableRef}
              model={models.bottom}
              restockMode={activeMain === "stok"}
              editableColumns={activeMain === "stok"}
              appliedRestockColumns={appliedRestockColumns}
              onRestockCellChange={onRestockCellChange}
              onRestockColumnsChange={onRestockColumnsChange}
              onRestockColumnDelete={onRestockColumnDelete}
              onRestockRowDelete={onRestockRowDelete}
              restockApplyRevision={restockApplyRevision}
              restoredCellEdits={restoredCellEdits}
            />

            <div className={buttonStyles.bottomControls}>
              <div className={buttonStyles.btnGroupLeft}>
                <button type="button" className={buttonStyles.dvrBtn} onClick={onDeleteSelected}>Hapus</button>
                <button type="button" className={buttonStyles.dvrBtn} onClick={handleOpenManual}>{manualLabel}</button>
              </div>
              <div className={buttonStyles.btnGroupLeft}>
                <button type="button" className={buttonStyles.dvrBtn} onClick={onSave}>Simpan</button>
                <button type="button" className={buttonStyles.dvrBtn} onClick={onCancel}>Batal</button>
                <button type="button" className={buttonStyles.dvrBtn} onClick={onApply}>{applyLabel}</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
