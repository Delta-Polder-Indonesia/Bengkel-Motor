import type { RestockColumnSnapshot } from "./tabelbase.types";

export const FIXED_MERK_COLUMN_ID = "restock-fixed-merk";
export const FIXED_MOTOR_COLUMN_ID = "restock-fixed-motor";

/** Kolom pertama tabel bawah yang tetap dan tidak dapat diedit. */
export const FIXED_BOTTOM_COLUMNS: RestockColumnSnapshot[] = [
  { id: "restock-original-1", title: "Kode Part", sourceIndex: 1, locked: true },
  { id: "restock-original-2", title: "Nama Sparepart", sourceIndex: 2, locked: true },
  { id: FIXED_MERK_COLUMN_ID, title: "Merk", sourceIndex: null, locked: true },
  { id: "restock-original-3", title: "Kategori", sourceIndex: 3, locked: true },
  { id: FIXED_MOTOR_COLUMN_ID, title: "Tipe Motor", sourceIndex: null, locked: true },
];

export const DEFAULT_STOCK_TOP_COLUMNS: RestockColumnSnapshot[] = [
  { id: "restock-original-0", title: "No", sourceIndex: 0 },
  { id: "restock-original-1", title: "Kode Part", sourceIndex: 1 },
  { id: "restock-original-2", title: "Nama Sparepart / Barang", sourceIndex: 2 },
  { id: "restock-original-3", title: "Kategori", sourceIndex: 3 },
  { id: "restock-original-4", title: "Stok", sourceIndex: 4 },
  { id: "restock-original-5", title: "Harga Jual", sourceIndex: 5 },
  { id: "restock-original-6", title: "Rak", sourceIndex: 6 },
];

const DEFAULT_BOTTOM_DYNAMIC_COLUMNS: RestockColumnSnapshot[] = [
  { id: "restock-original-4", title: "Stok", sourceIndex: 4 },
  { id: "restock-original-5", title: "Harga Jual", sourceIndex: 5 },
  { id: "restock-original-6", title: "Rak", sourceIndex: 6 },
];

const DYNAMIC_BOTTOM_SOURCE_INDICES = [4, 5, 6];
// Kolom asli tabel atas tetap dipertahankan saat draft bawah diterapkan.
const TOP_PRESERVED_SOURCE_INDICES = new Set([0, 1, 2, 3]);

const cloneColumn = (column: RestockColumnSnapshot): RestockColumnSnapshot => ({ ...column });

/** Menyusun kolom bawah: lima kolom tetap plus kolom dinamis yang boleh diubah. */
export function createBottomRestockColumns(
  appliedColumns?: RestockColumnSnapshot[] | null,
): RestockColumnSnapshot[] {
  const fixedIds = new Set(FIXED_BOTTOM_COLUMNS.map((column) => column.id));
  const dynamicColumns = appliedColumns
    ? appliedColumns.filter((column) =>
      !fixedIds.has(column.id)
      && !column.locked
      && (column.sourceIndex === null
        || (column.sourceIndex !== null && DYNAMIC_BOTTOM_SOURCE_INDICES.includes(column.sourceIndex))))
    : DEFAULT_BOTTOM_DYNAMIC_COLUMNS;

  return [
    ...FIXED_BOTTOM_COLUMNS.map(cloneColumn),
    ...dynamicColumns.map(cloneColumn),
  ];
}

/**
 * Menerapkan perubahan kolom dinamis ke skema tabel atas tanpa mengubah
 * header tetap atau kolom asli yang tidak tampil di tabel bawah.
 */
export function applyBottomColumnDraft(
  currentColumns: RestockColumnSnapshot[],
  draftColumns: RestockColumnSnapshot[],
): RestockColumnSnapshot[] {
  const dynamicColumns = draftColumns.filter((column) => !column.locked);
  const dynamicIds = new Set(dynamicColumns.map((column) => column.id));
  const nextColumns = currentColumns
    .filter((column) =>
      !column.locked
      && ((column.sourceIndex !== null && TOP_PRESERVED_SOURCE_INDICES.has(column.sourceIndex))
        || dynamicIds.has(column.id)))
    .map((column) => {
      const draftColumn = dynamicColumns.find((item) => item.id === column.id);
      return draftColumn ? { ...column, title: draftColumn.title } : column;
    });

  dynamicColumns.forEach((column) => {
    if (nextColumns.some((item) => item.id === column.id)) return;
    nextColumns.push({
      id: column.id,
      title: column.title,
      sourceIndex: column.sourceIndex,
    });
  });

  return nextColumns;
}
