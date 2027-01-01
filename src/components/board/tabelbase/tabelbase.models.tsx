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
  partsMaster: Part[];
  filteredServices: ServiceItem[];
  mechanicsAssigned: MekanikPit[];
  partsOrderList: PartOrder[];
  serviceHistory: ServiceItem[];
  selectedTopId: string | null;
  selectedBottomId: string | null;
  onSelectTop: (id: string) => void;
  onSelectBottom: (id: string) => void;
  onEditMechanic: (id: string) => void;
  onToggleMechanicStatus: (id: string) => void;
  onDeleteBottom: (id: string, message?: string) => void;
  onFinishService: (antrian: string) => void;
  onPrint: (nopol: string) => void;
}

function aksiTabel(label: string, onClick: () => void) {
  const isDelete = label === "\u2715";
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

function stockCell(stock: number) {
  return stock <= 10
    ? <strong className={cellStyles.lowStock}>{stock} pcs</strong>
    : `${stock} pcs`;
}

/** Membangun model dua tabel tanpa menyimpan state tambahan. */
export function buildTabelbaseModels(context: TabelbaseModelContext): TabelbaseModels {
  const {
    activeMain,
    filteredMechanics,
    filteredParts,
    partsMaster,
    filteredServices,
    mechanicsAssigned,
    partsOrderList,
    serviceHistory,
    selectedTopId,
    selectedBottomId,
    onSelectTop,
    onSelectBottom,
    onEditMechanic,
    onToggleMechanicStatus,
    onDeleteBottom,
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
              aksiTabel("\u2715", () => onDeleteBottom(id, "Mekanik dihapus dari daftar Pit.")),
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
    // Tabel atas adalah tampilan master stok; panel bawah adalah area kerja
    // berbasis skema kasir yang nantinya diterbitkan ke Beranda.
    const stockColumns = ["No", "Kode Part", "Nama Sparepart / Barang", "Kategori", "Stok", "Harga Jual", "Rak"];
    const kasirColumns = ["Kode Part", "Nama Sparepart", "Merk", "Tipe Motor", "Harga Jual", "Stok"];
    return {
      top: {
        columns: stockColumns,
        rows: filteredParts.map((item, index) => ({
          id: item.code,
          selected: selectedTopId === item.code,
          onSelect: () => onSelectTop(item.code),
          extraCells: item.extraCells,
          cells: [
            index + 1,
            item.code,
            item.name,
            item.category,
            stockCell(item.stock),
            item.price,
            item.rak,
          ],
        })),
      },
      bottom: {
        columns: kasirColumns,
        rows: partsOrderList.map((item) => {
          const part = partsMaster.find((part) => part.code === item.code);
          const stock = item.stock ?? part?.stock;
          const stockDisplay = item.qtyAdd !== undefined
            ? `+${item.qtyAdd} pcs`
            : item.isNew && stock === undefined
              ? ""
              : stockCell(stock ?? 0);
          return {
            id: item.no,
            selected: selectedBottomId === item.no,
            onSelect: () => onSelectBottom(item.no),
            extraCells: item.extraCells,
            isNew: item.isNew,
            cells: [
              item.code,
              item.name,
              item.merk ?? part?.merk ?? "",
              item.motor ?? part?.motor ?? "",
              item.price ?? part?.price ?? "",
              stockDisplay,
            ],
          };
        }),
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
            aksiTabel("\u2715", () => onDeleteBottom(id, "Riwayat servis dihapus.")),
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
