import type { ArsipTransaksi } from "../../../data";
import type { ArchiveTreeFolder } from "./arsipTree.types";

interface BuildMonthTreeOptions {
  year: number;
  month: number;
  name: string;
  dates: string[];
  salesData: ArsipTransaksi[];
}

/** Mengubah tanggal arsip menjadi node file dalam satu folder bulan. */
export function buildMonthTree({
  year,
  month,
  name,
  dates,
  salesData,
}: BuildMonthTreeOptions): ArchiveTreeFolder {
  return {
    id: `month-${year}-${month}`,
    type: "folder",
    name,
    children: dates.map((date) => ({
      id: date,
      type: "file",
      name: date.slice(-2),
      date,
      weekday: new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
        weekday: "long",
      }),
      count: salesData.filter((item) => item.date === date).length,
    })),
  };
}
