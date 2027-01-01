import {
  forwardRef,
  isValidElement,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ColumnOptionsIcon, ColumnPlusIcon, TrashIcon } from "../../icons";
import type {
  RestockCellChange,
  RestockColumnSnapshot,
  TableModel,
  TableRowModel,
} from "./tabelbase.types";
import styles from "./TabelbaseDataTable.module.css";

interface TabelbaseDataTableProps {
  model: TableModel;
  isTop?: boolean;
  restockMode?: boolean;
  editableColumns?: boolean;
  /** Skema terakhir yang sudah diterapkan ke tabel atas. */
  appliedRestockColumns?: RestockColumnSnapshot[];
  /** Skema tabel atas untuk proporsi kolom; tidak diubah oleh draft bawah. */
  restockColumnLayout?: RestockColumnSnapshot[];
  onRestockCellChange?: (change: RestockCellChange) => void;
  onRestockColumnsChange?: (columns: RestockColumnSnapshot[]) => void;
  onRestockColumnDelete?: (columnId: string) => void;
  onRestockRowDelete?: (rowKey: string) => void;
  /** Naik setiap kali draft Restock diterapkan; membersihkan edit baris kosong. */
  restockApplyRevision?: number;
  /** Edit sel yang dipulihkan (mis. setelah pindah menu). */
  restoredCellEdits?: Record<string, string>;
}

export interface TabelbaseDataTableHandle {
  addColumn: () => void;
}

interface RestockColumn {
  id: string;
  title: string;
  /** Indeks sel asli; null berarti kolom tambahan buatan pengguna. */
  sourceIndex: number | null;
}

// Kolom asli area kerja bawah dikunci berdasarkan identitas kolom
// (sourceIndex), bukan teks judulnya: mengganti judul tidak boleh membuka
// kunci, dan kolom tambahan yang diberi judul sama tidak ikut terkunci.
// Terkunci: No, Kode Part, Nama Sparepart, Merk, Tipe Motor.
const LOCKED_SOURCE_INDICES = new Set([0, 1, 2, 3, 4]);

// Kolom asli nomor 0 ("No") hanya nomor baris sehingga selnya read-only.
const READ_ONLY_SOURCE_INDEX = 0;

const isBottomHeaderLocked = (column: RestockColumn | undefined) => {
  if (!column || column.sourceIndex === null) return false;
  return LOCKED_SOURCE_INDICES.has(column.sourceIndex);
};

const isBottomCellReadOnly = (column: RestockColumn | undefined) => {
  if (!column || column.sourceIndex === null) return false;
  return column.sourceIndex === READ_ONLY_SOURCE_INDEX;
};

interface MenuPosition {
  top: number;
  left: number;
}

interface CellPosition {
  rowKey: string;
  columnId: string;
  rowIndex: number;
  columnIndex: number;
}

const createRestockColumns = (labels: string[]): RestockColumn[] =>
  labels.map((title, index) => ({
    id: `restock-original-${index}`,
    title,
    sourceIndex: index,
  }));

const getRowKey = (row: TableRowModel | undefined, index: number) =>
  row?.id ?? `empty-${index}`;

const getCellKey = (rowKey: string, columnId: string) => `${rowKey}::${columnId}`;
const hasOwn = (value: Record<string, string>, key: string) =>
  Object.prototype.hasOwnProperty.call(value, key);

const RESTOCK_CONTROL_WIDTH = 44;
// Tabel atas dan area kerja bawah memakai daftar header yang sama
// (No + skema Stock Barang), sehingga bobot proporsi kolomnya satu sumber.
const STOCK_COLUMN_WEIGHTS = [0.05, 0.11, 0.22, 0.13, 0.15, 0.12, 0.09, 0.12, 0.06];
const EXTRA_COLUMN_WEIGHT = 0.12;

/** Proporsi kolom dari bobot skema tabel pemiliknya. */
function getRestockColumnPercentages(
  columns: RestockColumnSnapshot[],
  weights: number[],
): number[] {
  if (columns.length === 0) return [];
  const columnWeights = columns.map((column) =>
    column.sourceIndex === null
      ? EXTRA_COLUMN_WEIGHT
      : weights[column.sourceIndex] ?? EXTRA_COLUMN_WEIGHT,
  );
  const total = columnWeights.reduce((sum, weight) => sum + weight, 0);
  return columnWeights.map((weight) => weight / total);
}

function getRestockTableMinWidth(columnCount: number): number {
  return Math.max(680, columnCount * 128);
}

function nodeToText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeToText).join("");
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode };
    return nodeToText(props.children);
  }
  return "";
}

/** Menempatkan kursor di akhir teks, sama seperti placeCaretAtEnd pada HTML referensi. */
function placeCaretAtEnd(element: HTMLSpanElement) {
  element.focus();
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

/** Tabel native dengan baris kosong dan seleksi keyboard yang sama. */
export const TabelbaseDataTable = forwardRef<TabelbaseDataTableHandle, TabelbaseDataTableProps>(function TabelbaseDataTable({
  model,
  isTop = false,
  restockMode = false,
  editableColumns = false,
  appliedRestockColumns,
  restockColumnLayout,
  onRestockCellChange,
  onRestockColumnsChange,
  onRestockColumnDelete,
  onRestockRowDelete,
  restockApplyRevision = 0,
  restoredCellEdits,
}: TabelbaseDataTableProps, ref) {
  const manualRowCount = restockMode && !isTop
    ? model.rows.filter((row) => row.isNew).length
    : 0;
  const minimumRows = restockMode && isTop ? 0 : isTop ? 6 : 4 + manualRowCount;
  const dapatEdit = editableColumns && !isTop;
  const [restockColumns, setRestockColumns] = useState<RestockColumn[] | null>(null);
  const [cellEdits, setCellEdits] = useState<Record<string, string>>(
    () => ({ ...(restoredCellEdits ?? {}) }),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingCell, setEditingCell] = useState<CellPosition | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const activeEditRef = useRef<string | null>(null);
  const activeCellEditRef = useRef<string | null>(null);
  const addedColumnCounter = useRef(0);
  const editableRef = useRef<HTMLSpanElement | null>(null);
  const cellEditorRef = useRef<HTMLSpanElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const menuScrollIgnoreUntilRef = useRef(0);
  const tableWrapperRef = useRef<HTMLDivElement | null>(null);
  const rowSignaturesRef = useRef<Record<string, string>>({});

  const rowCount = Math.max(minimumRows, model.rows.length);
  const columns = dapatEdit
    ? restockColumns ?? appliedRestockColumns ?? createRestockColumns(model.columns)
    : [];
  const rows: TableRowModel[] = dapatEdit
    ? model.rows.map((row) => ({
        ...row,
        cells: columns.map((column) =>
          column.sourceIndex === null
            ? row.extraCells?.[column.id] ?? null
            : row.cells[column.sourceIndex],
        ),
      }))
    : model.rows;

  const canEditPosition = (columnIndex: number) => {
    // Seluruh sel area kerja bawah dapat diedit kecuali kolom nomor baris;
    // baris kosong menjadi area input untuk membuat draft barang baru.
    const column = columns[columnIndex];
    if (!column) return false;
    return !isBottomCellReadOnly(column);
  };

  // Skema kolom area kerja dimiliki App (bertahan saat pindah menu); saat
  // nilai itu berubah (mis. tombol Batal), tabel mengikuti.
  const appliedColumnsSignature = JSON.stringify(appliedRestockColumns ?? null);
  useEffect(() => {
    if (!dapatEdit || !appliedRestockColumns) return;
    setRestockColumns(appliedRestockColumns.map((column) => ({ ...column })));
  }, [dapatEdit, appliedColumnsSignature]);

  const columnsSignature = JSON.stringify(columns);
  const rowSignatures = model.rows.map((row, index) => ({
    key: getRowKey(row, index),
    value: JSON.stringify([
      row.isNew ?? false,
      row.cells.map(nodeToText),
    ]),
  }));
  const rowsSignature = JSON.stringify(rowSignatures);

  useEffect(() => {
    if (!dapatEdit) return;
    const activeRowKeys = new Set(
      Array.from({ length: rowCount }, (_, index) => getRowKey(model.rows[index], index)),
    );
    const activeColumnIds = new Set(columns.map((column) => column.id));
    const currentRowSignatures: Record<string, string> = {};
    rowSignatures.forEach(({ key, value }) => {
      currentRowSignatures[key] = value;
    });
    const changedRowKeys = new Set(
      Object.keys(rowSignaturesRef.current).filter((key) =>
        !(key in currentRowSignatures)
        || rowSignaturesRef.current[key] !== currentRowSignatures[key]
      ),
    );
    rowSignaturesRef.current = currentRowSignatures;
    setCellEdits((current) => {
      const next = { ...current };
      Object.keys(next).forEach((key) => {
        const separator = key.indexOf("::");
        const rowKey = separator < 0 ? "" : key.slice(0, separator);
        if (
          separator < 0
          || !activeRowKeys.has(rowKey)
          || changedRowKeys.has(rowKey)
          || !activeColumnIds.has(key.slice(separator + 2))
        ) {
          delete next[key];
        }
      });
      return Object.keys(next).length === Object.keys(current).length ? current : next;
    });
    const editingRowKey = editingCell?.rowKey
      ?? activeCellEditRef.current?.split("::")[0];
    if (
      editingRowKey
      && (!activeRowKeys.has(editingRowKey) || changedRowKeys.has(editingRowKey))
    ) {
      activeCellEditRef.current = null;
      setEditingCell(null);
    }
  }, [rowsSignature, columnsSignature]);

  // Revisi naik saat draft dikonsumsi (Tambah Stok) atau dibekukan (Simpan).
  // Kunci "empty-N" tidak stabil antar render sehingga tidak bisa diandalkan
  // pada efek di atas; revisi menjadi sinyal pembersihan edit sel.
  const prevApplyRevisionRef = useRef(restockApplyRevision);
  useEffect(() => {
    if (prevApplyRevisionRef.current === restockApplyRevision) return;
    prevApplyRevisionRef.current = restockApplyRevision;
    // Seluruh edit sel sudah dibekukan ke baris draft, jadi tampilan cukup
    // membaca nilai baris (model) agar tidak ada draft hantu.
    setCellEdits((current) => (Object.keys(current).length > 0 ? {} : current));
    if (editingCell) {
      activeCellEditRef.current = null;
      setEditingCell(null);
    }
  }, [restockApplyRevision, editingCell]);

  const topRestockColumns: RestockColumnSnapshot[] = restockMode && isTop
    ? restockColumnLayout ?? model.columns.map((title, index) => ({
        id: `restock-original-${index}`,
        title,
        sourceIndex: index,
      }))
    : [];
  const restockLayoutColumns = isTop ? topRestockColumns : columns;
  const restockPercentages = getRestockColumnPercentages(
    restockLayoutColumns,
    STOCK_COLUMN_WEIGHTS,
  );
  const restockMinWidth = getRestockTableMinWidth(restockLayoutColumns.length);

  useEffect(() => {
    if (!dapatEdit) return;
    onRestockColumnsChange?.(columns.map((column) => ({ ...column })));
  }, [dapatEdit, columnsSignature, onRestockColumnsChange]);

  // Setelah skema di-push, kembalikan posisi horizontal ke awal agar
  // kolom tabel atas dan bawah sejajar tanpa sisa scroll draft.
  useEffect(() => {
    if (!appliedRestockColumns || !tableWrapperRef.current) return;
    tableWrapperRef.current.scrollLeft = 0;
  }, [appliedRestockColumns]);

  const makePosition = (rowIndex: number, columnIndex: number): CellPosition | null => {
    if (rowIndex < 0 || rowIndex >= rowCount || columnIndex < 0 || columnIndex >= columns.length) {
      return null;
    }
    return {
      rowKey: getRowKey(rows[rowIndex], rowIndex),
      columnId: columns[columnIndex].id,
      rowIndex,
      columnIndex,
    };
  };

  const findNextEditablePosition = (
    rowIndex: number,
    columnIndex: number,
    nextAction: "down" | "right",
  ) => {
    if (columns.length === 0) return null;
    const total = rowCount * columns.length;
    const current = rowIndex * columns.length + columnIndex;
    const step = nextAction === "down" ? columns.length : 1;
    for (let index = current + step; index < total; index += step) {
      const nextRow = Math.floor(index / columns.length);
      const nextColumn = index % columns.length;
      if (canEditPosition(nextColumn)) {
        return makePosition(nextRow, nextColumn);
      }
    }
    return null;
  };

  const resolvePosition = (position: CellPosition) => {
    const rowIndex = Array.from({ length: rowCount }, (_, index) => index).find(
      (index) => getRowKey(rows[index], index) === position.rowKey,
    );
    const columnIndex = columns.findIndex((column) => column.id === position.columnId);
    if (rowIndex === undefined || columnIndex < 0) return null;
    return {
      rowIndex,
      columnIndex,
      row: rows[rowIndex],
      column: columns[columnIndex],
    };
  };

  const getCellDetails = (position: CellPosition) => {
    const resolved = resolvePosition(position);
    if (!resolved) return null;
    const key = getCellKey(position.rowKey, position.columnId);
    const original = resolved.row?.cells[resolved.columnIndex];
    const hasEdit = hasOwn(cellEdits, key);
    return {
      ...resolved,
      key,
      original,
      hasEdit,
      displayValue: hasEdit ? cellEdits[key] : original,
      editorValue: hasEdit ? cellEdits[key] : nodeToText(original),
    };
  };

  useEffect(() => {
    if (dapatEdit) return;
    activeEditRef.current = null;
    activeCellEditRef.current = null;
    setEditingId(null);
    setEditingCell(null);
    setOpenMenuId(null);
    setMenuPosition(null);
  }, [dapatEdit]);

  useEffect(() => {
    if (!editingId) return;
    const element = editableRef.current;
    if (element) placeCaretAtEnd(element);
  }, [editingId]);

  useEffect(() => {
    if (!editingCell) return;
    const element = cellEditorRef.current;
    if (element) placeCaretAtEnd(element);
  }, [editingCell]);

  useEffect(() => {
    if (!openMenuId) return;
    const close = () => {
      setOpenMenuId(null);
      setMenuPosition(null);
    };
    const handleDocumentClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (dropdownRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest("[data-restock-column-trigger]")) return;
      close();
    };
    const handleScroll = () => {
      // Browser dapat mengirim scroll lanjutan setelah trigger diklik.
      // Jangan menutup menu yang baru saja dibuka oleh event tersebut.
      if (performance.now() < menuScrollIgnoreUntilRef.current) return;
      close();
    };
    const wrapper = tableWrapperRef.current;
    document.addEventListener("click", handleDocumentClick);
    wrapper?.addEventListener("scroll", handleScroll);
    window.addEventListener("resize", handleScroll);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
      wrapper?.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [openMenuId]);

  const closeDropdown = () => {
    setOpenMenuId(null);
    setMenuPosition(null);
  };

  const commitCellEdit = (
    position: CellPosition,
    nextAction: "down" | "right" | null,
    value: string,
  ) => {
    const key = getCellKey(position.rowKey, position.columnId);
    if (activeCellEditRef.current !== key) return;
    const details = getCellDetails(position);
    activeCellEditRef.current = null;
    if (!details) {
      setEditingCell(null);
      return;
    }

    const cleanValue = value.replace(/\r?\n|\r/g, "");
    const originalText = nodeToText(details.original);
    onRestockCellChange?.({
      key,
      rowKey: position.rowKey,
      columnId: position.columnId,
      sourceIndex: details.column.sourceIndex,
      value: cleanValue,
    });
    setCellEdits((current) => {
      const next = { ...current };
      if (cleanValue === originalText) {
        if (!hasOwn(current, key)) return current;
        delete next[key];
      } else {
        next[key] = cleanValue;
      }
      return next;
    });

    const nextPosition = nextAction
      ? findNextEditablePosition(details.rowIndex, details.columnIndex, nextAction)
      : null;
    if (nextPosition) rows[nextPosition.rowIndex]?.onSelect();
    setEditingCell(nextPosition);
    activeCellEditRef.current = nextPosition
      ? getCellKey(nextPosition.rowKey, nextPosition.columnId)
      : null;
    closeDropdown();
  };

  const cancelCellEdit = (position: CellPosition) => {
    const key = getCellKey(position.rowKey, position.columnId);
    if (activeCellEditRef.current !== key) return;
    activeCellEditRef.current = null;
    setEditingCell(null);
    closeDropdown();
  };

  const simpanHeader = (id: string, value: string) => {
    if (activeEditRef.current !== id) return;
    const column = columns.find((item) => item.id === id);
    activeEditRef.current = null;
    setEditingId(null);
    if (!column || isBottomHeaderLocked(column)) return;

    const nama = value.replace(/\r?\n|\r/g, "").trim();
    if (nama) {
      const nextColumns = columns.map((item) =>
        item.id === id ? { ...item, title: nama } : item,
      );
      setRestockColumns(nextColumns);
      onRestockColumnsChange?.(nextColumns);
    }
  };

  const batalkanEdit = (id: string) => {
    if (activeEditRef.current !== id) return;
    activeEditRef.current = null;
    setEditingId(null);
  };

  const mulaiEdit = (id: string) => {
    if (!dapatEdit || isBottomHeaderLocked(columns.find((column) => column.id === id))) return;
    if (editingCell && activeCellEditRef.current === getCellKey(editingCell.rowKey, editingCell.columnId)) {
      commitCellEdit(editingCell, null, cellEditorRef.current?.textContent ?? "");
    } else {
      setEditingCell(null);
    }
    activeEditRef.current = id;
    closeDropdown();
    setEditingId(id);
  };

  const startCellEdit = (position: CellPosition) => {
    if (!dapatEdit || !canEditPosition(position.columnIndex)) return;
    rows[position.rowIndex]?.onSelect();
    if (activeEditRef.current) {
      simpanHeader(activeEditRef.current, editableRef.current?.textContent ?? "");
    } else {
      setEditingId(null);
    }
    if (editingCell && activeCellEditRef.current === getCellKey(editingCell.rowKey, editingCell.columnId)) {
      commitCellEdit(editingCell, null, cellEditorRef.current?.textContent ?? "");
    }
    activeCellEditRef.current = getCellKey(position.rowKey, position.columnId);
    setEditingCell(position);
    closeDropdown();
  };

  const handleHeaderKeyDown = (
    event: ReactKeyboardEvent<HTMLSpanElement>,
    id: string,
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      simpanHeader(id, event.currentTarget.textContent ?? "");
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      batalkanEdit(id);
    }
  };

  const handleCellKeyDown = (
    event: ReactKeyboardEvent<HTMLSpanElement>,
    position: CellPosition,
  ) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      commitCellEdit(position, "down", event.currentTarget.textContent ?? "");
    } else if (event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      commitCellEdit(position, "right", event.currentTarget.textContent ?? "");
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancelCellEdit(position);
    }
  };

  const handlePlainTextPaste = (event: ReactClipboardEvent<HTMLSpanElement>) => {
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain").replace(/\r?\n|\r/g, " ");
    const inserted = document.execCommand("insertText", false, text);
    if (inserted) return;

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    range.deleteContents();
    const textNode = document.createTextNode(text);
    range.insertNode(textNode);
    range.setStartAfter(textNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const toggleDropdown = (id: string, trigger: HTMLButtonElement) => {
    if (isBottomHeaderLocked(columns.find((column) => column.id === id))) return;
    if (openMenuId === id) {
      closeDropdown();
      return;
    }
    closeDropdown();
    menuScrollIgnoreUntilRef.current = performance.now() + 200;
    const rect = trigger.getBoundingClientRect();
    const dropdownWidth = dropdownRef.current?.offsetWidth || 148;
    let left = rect.right - dropdownWidth;
    if (left < 8) left = rect.left;
    setOpenMenuId(id);
    setMenuPosition({ top: rect.bottom + 4, left });
  };

  const addColumn = () => {
    if (editingCell && activeCellEditRef.current === getCellKey(editingCell.rowKey, editingCell.columnId)) {
      commitCellEdit(editingCell, null, cellEditorRef.current?.textContent ?? "");
    } else {
      setEditingCell(null);
    }
    closeDropdown();
    const newIndex = columns.length;
    let newColumnId = "";
    do {
      addedColumnCounter.current += 1;
      newColumnId = `restock-added-${addedColumnCounter.current}`;
    } while (columns.some((column) => column.id === newColumnId));
    const newColumn: RestockColumn = {
      id: newColumnId,
      title: `Kolom ${newIndex + 1}`,
      sourceIndex: null,
    };
    const nextColumns = [...columns, newColumn];
    setRestockColumns(nextColumns);
    onRestockColumnsChange?.(nextColumns);
    activeEditRef.current = newColumn.id;
    setEditingId(newColumn.id);
  };

  const deleteColumn = () => {
    const id = openMenuId;
    if (!id || columns.length <= 1) return;
    const column = columns.find((item) => item.id === id);
    if (!column || isBottomHeaderLocked(column)) return;
    const nextColumns = columns.filter((item) => item.id !== id);
    setRestockColumns(nextColumns);
    onRestockColumnsChange?.(nextColumns);
    if (editingId === id) {
      activeEditRef.current = null;
      setEditingId(null);
    }
    if (editingCell?.columnId === id) {
      activeCellEditRef.current = null;
      setEditingCell(null);
    }
    onRestockColumnDelete?.(id);
    closeDropdown();
  };

  useImperativeHandle(ref, () => ({ addColumn }));

  const pilihDenganKeyboard = (
    event: ReactKeyboardEvent<HTMLTableRowElement>,
    onSelect: () => void,
  ) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect();
    }
  };

  const renderRestockCell = (
    row: TableRowModel | undefined,
    rowIndex: number,
    column: RestockColumn,
    columnIndex: number,
  ) => {
    const position: CellPosition = {
      rowKey: getRowKey(row, rowIndex),
      columnId: column.id,
      rowIndex,
      columnIndex,
    };
    const details = getCellDetails(position);
    if (!details) return null;
    const readOnly = !canEditPosition(columnIndex);
    const isEditing = !readOnly
      && editingCell?.rowKey === position.rowKey
      && editingCell.columnId === column.id;

    return (
      <td
        key={column.id}
        className={`${styles.dataCell} ${isEditing ? styles.cellEditing : ""}`}
        onClick={(event) => {
          if (readOnly) return;
          event.stopPropagation();
          if (!isEditing) startCellEdit(position);
        }}
      >
        {isEditing ? (
          <span
            key="cell-editing"
            ref={(element) => {
              cellEditorRef.current = element;
            }}
            className={styles.cellEditableInput}
            contentEditable
            suppressContentEditableWarning
            spellCheck={false}
            role="textbox"
            aria-label={`Isi baris ${rowIndex + 1} kolom ${column.title}`}
            onKeyDownCapture={(event) => handleCellKeyDown(event, position)}
            onBlur={(event) => {
              if (activeCellEditRef.current !== details.key) return;
              commitCellEdit(position, null, event.currentTarget.textContent ?? "");
            }}
            onPaste={handlePlainTextPaste}
          >
            {details.editorValue}
          </span>
        ) : (
          <span key="cell-display" className={styles.cellTextDisplay}>
            {details.displayValue}
          </span>
        )}
      </td>
    );
  };

  if (restockMode && isTop && model.rows.length === 0) {
    return <div className={styles.restockTopPlaceholder} aria-hidden="true" />;
  }

  if (!dapatEdit) {
    return (
      <div className={`${styles.tableBox} ${isTop ? styles.tableBoxTop : styles.tableBoxBottom} ${restockMode && isTop ? styles.restockTopBox : ""}`}>
        <div className={styles.tableScrollX}>
          <table
            className={`${styles.dvrTable} ${restockMode && isTop ? styles.restockTopTable : ""}`}
            style={restockMode && isTop ? { minWidth: restockMinWidth } : undefined}
          >
            {restockMode && isTop && (
              <colgroup>
                {topRestockColumns.map((column, index) => (
                  <col key={column.id} style={{ width: `${restockPercentages[index] * 100}%` }} />
                ))}
                {/* Ruang 44 px ini digabung ke sel terakhir, bukan strip kosong. */}
                <col style={{ width: RESTOCK_CONTROL_WIDTH }} />
              </colgroup>
            )}
            <thead>
              <tr>
                {model.columns.map((label, index) => (
                  <th
                    key={`${label}-${index}`}
                    scope="col"
                    colSpan={restockMode && isTop && index === model.columns.length - 1 ? 2 : undefined}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: rowCount }, (_, rowIndex) => {
                const row = model.rows[rowIndex];
                if (!row) {
                  return (
                    <tr key={`empty-${rowIndex}`} aria-hidden="true">
                      {model.columns.map((_, cellIndex) => (
                        <td
                          key={cellIndex}
                          colSpan={restockMode && isTop && cellIndex === model.columns.length - 1 ? 2 : undefined}
                        />
                      ))}
                    </tr>
                  );
                }
                return (
                  <tr
                    key={row.id}
                    className={row.selected ? styles.selectedRow : undefined}
                    tabIndex={0}
                    aria-selected={row.selected}
                    onClick={row.onSelect}
                    onKeyDown={(event) => pilihDenganKeyboard(event, row.onSelect)}
                  >
                    {row.cells.map((cell, cellIndex) => (
                      <td
                        key={cellIndex}
                        colSpan={restockMode && isTop && cellIndex === model.columns.length - 1 ? 2 : undefined}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <>
      <div ref={tableWrapperRef} className={styles.restockTableWrapper}>
        <table
          className={styles.restockTable}
          aria-label="Tabel Order Sparepart"
          style={{ minWidth: restockMinWidth }}
        >
          <colgroup>
            {columns.map((column, index) => (
              <col key={column.id} style={{ width: `${restockPercentages[index] * 100}%` }} />
            ))}
            <col style={{ width: RESTOCK_CONTROL_WIDTH }} />
          </colgroup>
          <thead>
            <tr>
              {columns.map((column) => {
                const locked = isBottomHeaderLocked(column);
                const headerTitle = column.title;
                const isEditing = !locked && editingId === column.id;
                return (
                  <th
                    key={column.id}
                    scope="col"
                  >
                    <div
                      className={`${styles.headerSplitBox} ${isEditing ? styles.headerSplitBoxEditing : ""} ${locked ? styles.headerSplitBoxLocked : ""}`}
                    >
                      <div
                        className={styles.headerLeftEdit}
                        title={locked ? "Header kolom terkunci (tidak dapat diedit)" : "Klik untuk mengedit nama kolom"}
                        onClick={locked ? undefined : (event) => {
                          if (isEditing) {
                            if (event.target === event.currentTarget && editableRef.current) {
                              placeCaretAtEnd(editableRef.current);
                            }
                            return;
                          }
                          mulaiEdit(column.id);
                        }}
                      >
                        {isEditing ? (
                          <span
                            key="editing"
                            ref={(element) => {
                              editableRef.current = element;
                            }}
                            className={styles.headerEditableText}
                            contentEditable
                            suppressContentEditableWarning
                            spellCheck={false}
                            role="textbox"
                            aria-label="Edit judul kolom"
                            onKeyDownCapture={(event) => handleHeaderKeyDown(event, column.id)}
                            onBlur={(event) => {
                              if (activeEditRef.current !== column.id) return;
                              simpanHeader(column.id, event.currentTarget.textContent ?? "");
                            }}
                            onPaste={handlePlainTextPaste}
                          >
                            {headerTitle}
                          </span>
                        ) : (
                          <span key="label" className={styles.headerTitleLabel}>{headerTitle}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        className={`${styles.headerRightTrigger} ${!locked && openMenuId === column.id ? styles.headerRightTriggerActive : ""}`}
                        title={locked ? "Header kolom terkunci" : "Opsi kolom"}
                        aria-label={locked ? `Header kolom ${headerTitle} terkunci` : `Opsi kolom ${headerTitle}`}
                        aria-expanded={!locked && openMenuId === column.id}
                        data-restock-column-trigger={locked ? undefined : column.id}
                        onMouseDown={locked ? undefined : (event) => event.preventDefault()}
                        onClick={locked ? undefined : (event) => {
                          event.stopPropagation();
                          toggleDropdown(column.id, event.currentTarget);
                        }}
                      >
                        <ColumnOptionsIcon />
                      </button>
                    </div>
                  </th>
                );
              })}
              <th className={styles.addColTh} scope="col">
                <button
                  type="button"
                  className={styles.addColBtn}
                  title="Tambah kolom baru"
                  aria-label="Tambah kolom baru"
                  onClick={addColumn}
                >
                  <ColumnPlusIcon />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rowCount }, (_, rowIndex) => {
              const row = rows[rowIndex];
              return (
                <tr
                  key={row?.id ?? `empty-${rowIndex}`}
                  tabIndex={row ? 0 : undefined}
                  aria-selected={row?.selected}
                  onClick={row?.onSelect}
                  onKeyDown={row ? (event) => pilihDenganKeyboard(event, row.onSelect) : undefined}
                >
                  {columns.map((column, columnIndex) =>
                    renderRestockCell(row, rowIndex, column, columnIndex),
                  )}
                  <td className={styles.spacerCell}>
                    <button
                      type="button"
                      className={styles.deleteRowBtn}
                      title={row ? `Hapus baris ${rowIndex + 1}` : "Baris kosong"}
                      aria-label={row ? `Hapus baris ${rowIndex + 1}` : `Baris kosong ${rowIndex + 1}`}
                      disabled={!row || !onRestockRowDelete}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (row) onRestockRowDelete?.(row.id);
                      }}
                    >
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {createPortal(
        <div
          ref={dropdownRef}
          className={`${styles.colActionDropdown} ${openMenuId ? styles.colActionDropdownShow : ""}`}
          role="menu"
          style={menuPosition ? { top: menuPosition.top, left: menuPosition.left } : undefined}
        >
          <button
            type="button"
            className={styles.dropdownDeleteBtn}
            role="menuitem"
            disabled={columns.length <= 1}
            onClick={deleteColumn}
          >
            <TrashIcon />
            <span>Hapus Kolom</span>
          </button>
        </div>,
        document.body,
      )}
    </>
  );
});
