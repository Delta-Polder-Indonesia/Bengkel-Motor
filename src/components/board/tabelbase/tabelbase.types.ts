import type { ReactNode } from "react";

export interface TableRowModel {
  id: string;
  cells: ReactNode[];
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

export type ModalState =
  | { type: "mechanic-add" }
  | { type: "mechanic-edit"; id: string }
  | { type: "part-add" }
  | { type: "part-stock"; code: string }
  | { type: "service-add" }
  | { type: "search" };
