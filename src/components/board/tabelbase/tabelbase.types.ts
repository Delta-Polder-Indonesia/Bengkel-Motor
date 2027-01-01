import type { ReactNode } from "react";
import type { DraftSelStok } from "../../../data";

export interface TableRowModel {
  id: string;
  cells: ReactNode[];
  /** Nilai untuk kolom tambahan yang tidak memiliki field asli. */
  extraCells?: Record<string, string>;
  /** Baris manual yang ditambahkan dari tombol Collom baru. */
  isNew?: boolean;
  selected: boolean;
  onSelect: () => void;
}

export interface TableModel {
  columns: string[];
  rows: TableRowModel[];
}

export interface TabelbaseModels {
  top: TableModel;
  bottom: TableModel;
}

/** Perubahan satu sel pada draft Restock yang menunggu diterapkan. */
export type RestockCellChange = DraftSelStok;

/** Struktur kolom draft Restock yang akan di-push ke tabel atas. */
export interface RestockColumnSnapshot {
  id: string;
  title: string;
  sourceIndex: number | null;
}

export type ModalState =
  | { type: "mechanic-add" }
  | { type: "mechanic-edit"; id: string }
  | { type: "part-add" }
  | { type: "part-stock"; code: string }
  | { type: "service-add" }
  | { type: "search" };
