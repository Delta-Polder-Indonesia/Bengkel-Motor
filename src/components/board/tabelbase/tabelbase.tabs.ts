/**
 * Daftar tab utama panel Tambah produk. Dipakai bersama oleh
 * `TabelbaseWorkspace` dan `MekanikPanel` agar navbar tetap satu sumber.
 */
import type { ComponentType } from "react";
import {
  MechanicIcon,
  ServiceMotorIcon,
  StockBoxIcon,
  SystemMonitorIcon,
  TransactionIcon,
  type IconProps,
} from "../../icons";
import type { TabelbaseTabId } from "../../../data";

export interface TabUtamaTabelbase {
  id: TabelbaseTabId;
  label: string;
  Icon: ComponentType<IconProps>;
}

export const MAIN_TABS: TabUtamaTabelbase[] = [
  { id: "mekanik", label: "MEKANIK", Icon: MechanicIcon },
  { id: "servis", label: "SERVIS", Icon: ServiceMotorIcon },
  { id: "transaksi", label: "TRANSAKSI", Icon: TransactionIcon },
  { id: "stok", label: "STOK BARANG", Icon: StockBoxIcon },
  { id: "sistem", label: "SISTEM", Icon: SystemMonitorIcon },
];
