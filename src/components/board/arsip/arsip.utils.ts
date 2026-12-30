import type { KategoriArsip } from "../../../data";

export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const MONTHS_FULL = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export const CATEGORIES: Array<{ value: "ALL" | KategoriArsip; label: string }> = [
  { value: "ALL", label: "Semua Transaksi" },
  { value: "Servis", label: "Servis & Tune Up" },
  { value: "Oli", label: "Oli & Pelumas" },
  { value: "Sparepart", label: "Sparepart Motor" },
  { value: "Ban", label: "Ban & Velg" },
];

export interface ArchiveState {
  year: number;
  month: number;
  selectedDate: string | null;
  category: "ALL" | KategoriArsip;
  searchQuery: string;
}

export const pad = (value: number) => String(value).padStart(2, "0");
export const dateString = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const shortAmount = (value: number) => {
  if (value === 0) return "0";
  if (value >= 1000000) return `${(value / 1000000).toFixed(1).replace(".0", "")}jt`;
  return `${Math.round(value / 1000)}rb`;
};

export const clockString = (date: Date) =>
  `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
