import type {
  Mekanik,
  MekanikPit,
  Part,
  PartOrder,
  ServiceItem,
  TabelbaseTabId,
} from "../../../data";
import { Tooltip } from "../../tooltip";
import cellStyles from "./TabelbaseCells.module.css";
import type { TabelbaseModels } from "./tabelbase.types";

interface TabelbaseModelContext {
  activeMain: TabelbaseTabId;
  filteredMechanics: Mekanik[];
  filteredParts: Part[];
  filteredServices: ServiceItem[];
  mechanicsAssigned: MekanikPit[];
  partsOrderList: PartOrder[];
  serviceHistory: ServiceItem[];
  selectedTopId: string | null;
  selectedBottomId: string | null;
  onSelectTop: (id: string) => void;
  onSelectBottom: (id: string) => void;
  onEditMechanic: (id: string) => void;
  onQuickAddStock: (code: string) => void;
  onToggleMechanicStatus: (id: string) => void;
  onDeleteBottom: (id: string, message?: string) => void;
  onRestock: (no: string) => void;
  onFinishService: (antrian: string) => void;
  onPrint: (nopol: string) => void;
}

function aksiTabel(label: string, onClick: () => void) {
  const isDelete = label === "✕";
  const button = (
    <button
      type="button"
      className={isDelete ? cellStyles.tblDel : cellStyles.tblAction}
      aria-label={isDelete ? "Hapus" : undefined}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      {label}
    </button>
  );
  if (!isDelete) return button;
  return (
    <Tooltip label="Hapus" side="bottom" align="end">
      {button}
    </Tooltip>
  );
}

function statusBadge(status: string, ready = false) {
  return (
    <span className={`${cellStyles.statusBadge} ${ready ? cellStyles.statusReady : cellStyles.statusBusy}`}>
      {status}
    </span>
  );
}

/** Membangun model dua tabel tanpa menyimpan state tambahan. */
export function buildTabelbaseModels(context: TabelbaseModelContext): TabelbaseModels {
  const {
    activeMain,
    filteredMechanics,
    filteredParts,
    filteredServices,
    mechanicsAssigned,
    partsOrderList,
    serviceHistory,
    selectedTopId,
    selectedBottomId,
    onSelectTop,
    onSelectBottom,
    onEditMechanic,
    onQuickAddStock,
    onToggleMechanicStatus,
    onDeleteBottom,
    onRestock,
    onFinishService,
    onPrint,
  } = context;

  if (activeMain === "mekanik") {
    return {
      top: {
        columns: ["No", "Edit", "ID Mekanik", "Nama Mekanik", "Spesialisasi", "No. HP", "Shift"],
        rows: filteredMechanics.map((item, index) => ({
          id: item.id,
          selected: selectedTopId === item.id,
          onSelect: () => onSelectTop(item.id),
          cells: [
            index + 1,
            aksiTabel("Ubah", () => onEditMechanic(item.id)),
            item.id,
            item.name,
            item.specialty,
            item.phone,
            item.shift,
          ],
        })),
      },
      bottom: {
        columns: ["No", "Pit / Jalur", "Ubah", "Hapus", "Status", "ID Mekanik", "Nama Mekanik", "Bidang Keahlian"],
        rows: mechanicsAssigned.map((item, index) => {
          const id = `${item.pit}-${item.id}`;
          return {
            id,
            selected: selectedBottomId === id,
            onSelect: () => onSelectBottom(id),
            cells: [
              index + 1,
              item.pit,
              aksiTabel("Ganti Status", () => onToggleMechanicStatus(id)),
              aksiTabel("✕", () => onDeleteBottom(id, "Mekanik dihapus dari daftar Pit.")),
              statusBadge(item.status, item.status === "Aktif Bertugas"),
              item.id,
              item.name,
              item.specialty,
            ],
          };
        }),
      },
    };
  }

  if (activeMain === "stok") {
    return {
      top: {
        columns: ["No", "Edit", "Kode Part", "Nama Sparepart / Barang", "Kategori", "Stok", "Harga Jual", "Rak"],
        rows: filteredParts.map((item, index) => ({
          id: item.code,
          selected: selectedTopId === item.code,
          onSelect: () => onSelectTop(item.code),
          cells: [
            index + 1,
            aksiTabel("+Stok", () => onQuickAddStock(item.code)),
            item.code,
            item.name,
            item.category,
            item.stock <= 10 ? <strong className={cellStyles.lowStock}>{item.stock} pcs</strong> : `${item.stock} pcs`,
            item.price,
            item.rak,
          ],
        })),
      },
      bottom: {
        columns: ["No", "No. Order", "Terima", "Hapus", "Status", "Kode Part", "Nama Barang", "Jumlah Tambah"],
        rows: partsOrderList.map((item, index) => ({
          id: item.no,
          selected: selectedBottomId === item.no,
          onSelect: () => onSelectBottom(item.no),
          cells: [
            index + 1,
            item.no,
            aksiTabel("Konfirmasi Masuk", () => onRestock(item.no)),
            aksiTabel("✕", () => onDeleteBottom(item.no, "Daftar restock dihapus.")),
            statusBadge(item.status),
            item.code,
            item.name,
            `+${item.qtyAdd} pcs`,
          ],
        })),
      },
    };
  }

  return {
    top: {
      columns: ["No", "Aksi", "No. Antrian", "No. Polisi", "Tipe Motor", "Keluhan / Servis", "Mekanik"],
      rows: filteredServices.map((item, index) => ({
        id: item.antrian,
        selected: selectedTopId === item.antrian,
        onSelect: () => onSelectTop(item.antrian),
        cells: [
          index + 1,
          aksiTabel("Selesai", () => onFinishService(item.antrian)),
          item.antrian,
          item.nopol,
          item.motor,
          item.keluhan,
          item.mekanik,
        ],
      })),
    },
    bottom: {
      columns: ["No", "Antrian", "Nota", "Hapus", "Status", "No. Polisi", "Motor", "Mekanik"],
      rows: serviceHistory.map((item, index) => {
        const id = `${item.antrian}-${item.nopol}`;
        return {
          id,
          selected: selectedBottomId === id,
          onSelect: () => onSelectBottom(id),
          cells: [
            index + 1,
            item.antrian,
            aksiTabel("Cetak", () => onPrint(item.nopol)),
            aksiTabel("✕", () => onDeleteBottom(id, "Riwayat servis dihapus.")),
            statusBadge(item.status, true),
            item.nopol,
            item.motor,
            item.mekanik,
          ],
        };
      }),
    },
  };
}
