import {
  useEffect,
  useRef,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import type { Part, PartOrder } from "../../../data";
import { useTabelbaseState } from "./useTabelbaseState";
import type { RestockCellChange } from "./tabelbase.types";
import { buatIdBerikutnya } from "./tabelbase.utils";

type RestockPartChanges = Partial<Pick<Part, "code" | "name" | "category" | "price" | "rak" | "merk" | "motor">>;

const EMPTY_ROW_FIELD_BY_COLUMN_ID: Record<string, keyof RestockPartChanges | "stock"> = {
  "restock-original-0": "code",
  "restock-original-1": "name",
  "restock-original-2": "merk",
  "restock-original-3": "category",
  "restock-original-4": "motor",
  "restock-original-5": "price",
  "restock-original-6": "stock",
};

interface UseTabelbasePanelOptions {
  partsMaster?: Part[];
  onPartsMasterChange?: Dispatch<SetStateAction<Part[]>>;
  partsOrderList?: PartOrder[];
  onPartsOrderListChange?: Dispatch<SetStateAction<PartOrder[]>>;
}

/** Operasi bisnis Tabelbase di atas state dan efek yang terpisah. */
export function useTabelbasePanel({
  partsMaster: controlledPartsMaster,
  onPartsMasterChange,
  partsOrderList: controlledPartsOrderList,
  onPartsOrderListChange,
}: UseTabelbasePanelOptions = {}) {
  const state = useTabelbaseState({
    partsMaster: controlledPartsMaster,
    onPartsMasterChange,
    partsOrderList: controlledPartsOrderList,
    onPartsOrderListChange,
  });
  // Draft sel disimpan di ref agar aksi Apply selalu membaca nilai terbaru,
  // termasuk saat blur dan klik tombol terjadi berurutan.
  const restockCellChangesRef = useRef<Record<string, RestockCellChange>>({});
  const {
    activeMain,
    mechanicsMaster,
    mechanicsAssigned,
    partsMaster,
    filteredParts,
    partsOrderList,
    serviceQueue,
    selectedTopId,
    selectedBottomId,
    modal,
    setMechanicsMaster,
    setMechanicsAssigned,
    setPartsMaster,
    setPartsOrderList,
    setServiceQueue,
    setServiceHistory,
    setSelectedTopId,
    setSelectedBottomId,
    setQuery,
    openManualForm,
    closeModal,
    resetSelection,
    showToast,
  } = state;

  // Ref menjaga clone tetap idempoten walau beberapa klik terjadi sebelum render.
  const partsOrderListRef = useRef(partsOrderList);
  useEffect(() => {
    partsOrderListRef.current = partsOrderList;
  }, [partsOrderList]);

  const ubahRestockCell = (change: RestockCellChange) => {
    restockCellChangesRef.current = {
      ...restockCellChangesRef.current,
      [change.key]: change,
    };
  };

  const hapusKolomRestock = (columnId: string) => {
    const next = { ...restockCellChangesRef.current };
    Object.entries(next).forEach(([key, change]) => {
      if (change.columnId === columnId) delete next[key];
    });
    restockCellChangesRef.current = next;
  };

  const hapusDraftRestock = (rowKey: string) => {
    const next = { ...restockCellChangesRef.current };
    Object.entries(next).forEach(([key, change]) => {
      if (change.rowKey === rowKey) delete next[key];
    });
    restockCellChangesRef.current = next;
  };

  const bacaDraftRestock = (order: PartOrder, part?: Part) => {
    const rowChanges = Object.values(restockCellChangesRef.current).filter(
      (change) => change.rowKey === order.no,
    );
    const valueFor = (sourceIndex: number) =>
      rowChanges.find((change) => change.sourceIndex === sourceIndex)?.value;
    const changes: RestockPartChanges = {};
    const setChange = (key: keyof RestockPartChanges, value: string | undefined) => {
      if (value !== undefined) changes[key] = value;
    };

    // Indeks mengikuti field asli pada tabel atas, bukan posisi kolom draft.
    setChange("code", valueFor(1));
    setChange("name", valueFor(2));
    setChange("category", valueFor(3));
    setChange("price", valueFor(5));
    setChange("rak", valueFor(6));

    const baseStock = part?.stock ?? order.stock ?? 0;
    const stockValue = valueFor(4);
    const stockMatch = stockValue?.replace(/,/g, "").match(/-?\d+/);
    const parsedStock = stockMatch ? Number.parseInt(stockMatch[0], 10) : null;
    const stock = stockValue === undefined
      ? order.qtyAdd !== undefined
        ? baseStock + order.qtyAdd
        : baseStock
      : parsedStock === null
        ? baseStock
        : stockValue.trim().startsWith("+")
          ? baseStock + parsedStock
          : parsedStock;
    const extraCells: Record<string, string> = {};
    rowChanges.forEach((change) => {
      if (change.sourceIndex === null) extraCells[change.columnId] = change.value;
    });

    return {
      sourceCode: order.code,
      stock,
      changes,
      extraCells,
    };
  };

  const bacaEmptyRowDraft = (order: PartOrder) => {
    const rowChanges = Object.values(restockCellChangesRef.current).filter(
      (change) => change.rowKey === order.no,
    );
    const valueForColumn = (columnId: string) =>
      rowChanges.find((change) => change.columnId === columnId)?.value;
    const valueForField = (field: keyof RestockPartChanges | "stock") => {
      const columnId = Object.keys(EMPTY_ROW_FIELD_BY_COLUMN_ID).find(
        (id) => EMPTY_ROW_FIELD_BY_COLUMN_ID[id] === field,
      );
      return columnId ? valueForColumn(columnId) : undefined;
    };
    const changes: RestockPartChanges = {};
    const setChange = (key: keyof RestockPartChanges, value: string | undefined) => {
      if (value !== undefined) changes[key] = value;
    };

    setChange("code", valueForField("code"));
    setChange("name", valueForField("name"));
    setChange("merk", valueForField("merk"));
    setChange("category", valueForField("category"));
    setChange("motor", valueForField("motor"));
    setChange("price", valueForField("price"));

    const stockValue = valueForField("stock");
    const stockMatch = stockValue?.replace(/,/g, "").match(/-?\d+/);
    const parsedStock = stockMatch ? Number.parseInt(stockMatch[0], 10) : null;
    const stock = parsedStock ?? 0;
    const extraCells: Record<string, string> = {};
    rowChanges.forEach((change) => {
      if (change.sourceIndex === null) extraCells[change.columnId] = change.value;
    });

    return {
      sourceCode: order.code,
      stock,
      changes,
      extraCells,
    };
  };

  const cloneStockRow = (code: string) => {
    const itemIndex = partsMaster.findIndex((part) => part.code === code);
    const item = partsMaster[itemIndex];
    if (!item) return;

    const existing = partsOrderListRef.current.find((order) => order.code === code);
    if (existing) {
      setSelectedTopId(code);
      setSelectedBottomId(existing.no);
      showToast(`${item.name} sudah ada di area kerja bawah.`);
      return;
    }

    const filteredIndex = filteredParts.findIndex((part) => part.code === code);
    const rowNumber = filteredIndex >= 0 ? filteredIndex + 1 : itemIndex + 1;
    const no = buatIdBerikutnya("ORD-", partsOrderListRef.current.map((order) => order.no));
    const draft: PartOrder = {
      no,
      code: item.code,
      name: item.name,
      category: item.category,
      price: item.price,
      rak: item.rak,
      stock: item.stock,
      rowNumber,
      extraCells: item.extraCells ? { ...item.extraCells } : undefined,
      supplier: "Supplier Utama",
      status: "Menunggu Masuk",
    };
    partsOrderListRef.current = [...partsOrderListRef.current, draft];
    setPartsOrderList(partsOrderListRef.current);
    setSelectedTopId(code);
    setSelectedBottomId(no);
    showToast(`${item.name} disalin ke area kerja bawah.`);
  };

  const tambahBarisBaru = () => {
    const no = buatIdBerikutnya("ORD-", partsOrderListRef.current.map((order) => order.no));
    const draft: PartOrder = {
      no,
      code: "",
      name: "",
      isNew: true,
      supplier: "Supplier Utama",
      status: "Menunggu Masuk",
    };
    partsOrderListRef.current = [...partsOrderListRef.current, draft];
    setPartsOrderList(partsOrderListRef.current);
    setSelectedTopId(null);
    setSelectedBottomId(no);
    showToast("Baris baru ditambahkan di tabel bawah.");
  };

  const terapkanDraftRestock = (orders: PartOrder[]) => {
    const emptyRowKeys = Array.from(new Set(
      Object.values(restockCellChangesRef.current)
        .map((change) => change.rowKey)
        .filter((rowKey) => rowKey.startsWith("empty-")),
    ));
    const emptyRowKeySet = new Set(emptyRowKeys);
    const existingOrderKeys = new Set(orders.map((order) => order.no));
    const emptyRowOrders: PartOrder[] = emptyRowKeys
      .filter((rowKey) => !existingOrderKeys.has(rowKey))
      .map((rowKey) => ({
        no: rowKey,
        code: "",
        name: "",
        isNew: true,
        supplier: "Supplier Utama",
        status: "Menunggu Masuk",
      }));
    const allOrders = [...orders, ...emptyRowOrders];
    if (allOrders.length === 0) {
      showToast("Tidak ada draft Restock untuk diterapkan.");
      return false;
    }

    const drafts = allOrders.map((order) => {
      const draft = emptyRowKeySet.has(order.no)
        ? bacaEmptyRowDraft(order)
        : bacaDraftRestock(order, partsMaster.find((part) => part.code === order.code));
      const changes = { ...draft.changes };
      if (changes.code !== undefined) changes.code = changes.code.trim();
      if (changes.name !== undefined) changes.name = changes.name.trim();
      return { order, draft: { ...draft, changes } };
    });
    const masterCodes = new Set(partsMaster.map((part) => part.code));
    const claimedCodes = new Map<string, string>();
    const sourceFinalCodes = new Map<string, string>();
    const validDrafts = drafts.filter(({ order, draft }) => {
      const sourceKey = order.isNew ? `new:${order.no}` : `source:${order.code}`;
      const previousCode = sourceFinalCodes.get(sourceKey);
      const code = draft.changes.code !== undefined
        ? draft.changes.code
        : order.isNew
          ? order.code
          : previousCode ?? order.code;
      const name = draft.changes.name ?? order.name;
      if (
        code.trim().length === 0
        || name.trim().length === 0
        || !Number.isFinite(draft.stock)
        || draft.stock < 0
      ) return false;

      if (order.isNew) {
        if (masterCodes.has(code) || claimedCodes.has(code)) return false;
      } else {
        if (!partsMaster.some((part) => part.code === order.code)) return false;
        // Mengubah kode draft lama tidak boleh menimpa barang lain.
        if (code !== order.code && masterCodes.has(code)) return false;
      }

      const owner = claimedCodes.get(code);
      if (owner && owner !== sourceKey) return false;
      if (
        previousCode
        && previousCode !== code
        && claimedCodes.get(previousCode) === sourceKey
      ) {
        claimedCodes.delete(previousCode);
      }
      claimedCodes.set(code, sourceKey);
      sourceFinalCodes.set(sourceKey, code);
      return true;
    });
    if (validDrafts.length === 0) {
      showToast("Draft Restock tidak valid atau barang tidak ditemukan.");
      return false;
    }

    // Gabungkan draft untuk barang yang sama sebelum menulis ke tabel atas.
    const updates = new Map<string, {
      stock: number;
      changes: RestockPartChanges;
      extraCells: Record<string, string>;
    }>();
    validDrafts.filter(({ order }) => !order.isNew).forEach(({ draft }) => {
      const current = updates.get(draft.sourceCode) ?? {
        stock: draft.stock,
        changes: {},
        extraCells: {},
      };
      current.stock = draft.stock;
      Object.assign(current.changes, draft.changes);
      Object.assign(current.extraCells, draft.extraCells);
      updates.set(draft.sourceCode, current);
    });
    const newParts: Part[] = validDrafts.filter(({ order }) => order.isNew).map(({ order, draft }) => ({
      code: draft.changes.code ?? order.code,
      name: draft.changes.name ?? order.name,
      category: draft.changes.category ?? order.category ?? "",
      stock: draft.stock,
      price: draft.changes.price ?? order.price ?? "Rp 0",
      rak: draft.changes.rak ?? order.rak ?? "-",
      merk: draft.changes.merk ?? order.merk,
      motor: draft.changes.motor ?? order.motor,
      extraCells: { ...order.extraCells, ...draft.extraCells },
    }));
    setPartsMaster((old) => [
      ...old.map((part) => {
        const update = updates.get(part.code);
        if (!update) return part;
        return {
          ...part,
          ...update.changes,
          stock: update.stock,
          extraCells: { ...part.extraCells, ...update.extraCells },
        };
      }),
      ...newParts,
    ]);

    const appliedIds = new Set(validDrafts.map(({ order }) => order.no));
    const remainingOrders = partsOrderListRef.current.filter((order) => !appliedIds.has(order.no));
    partsOrderListRef.current = remainingOrders;
    setPartsOrderList(remainingOrders);
    validDrafts.forEach(({ order }) => hapusDraftRestock(order.no));
    setSelectedBottomId(null);
    showToast(`${validDrafts.length} draft Restock diterapkan ke tabel atas.`);
    return true;
  };

  const simpanModal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const currentModal = modal;
    if (!currentModal) return;
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();

    switch (currentModal.type) {
      case "mechanic-add": {
        const name = value("name");
        if (!name) {
          showToast("Nama mekanik wajib diisi!");
          return;
        }
        const id = value("id") || buatIdBerikutnya("MK-", mechanicsMaster.map((item) => item.id));
        setMechanicsMaster((old) => [
          ...old,
          {
            id,
            name,
            specialty: value("specialty"),
            phone: value("phone") || "-",
            shift: value("shift") || "Pagi",
            status: "Tersedia",
          },
        ]);
        closeModal();
        showToast(`Mekanik ${name} berhasil didaftarkan!`);
        return;
      }
      case "mechanic-edit": {
        setMechanicsMaster((old) =>
          old.map((item) =>
            item.id === currentModal.id
              ? {
                  ...item,
                  name: value("name") || item.name,
                  specialty: value("specialty") || item.specialty,
                  phone: value("phone") || item.phone,
                }
              : item,
          ),
        );
        closeModal();
        showToast("Data mekanik berhasil diperbarui.");
        return;
      }
      case "part-add": {
        const name = value("name");
        if (!name) {
          showToast("Nama barang wajib diisi!");
          return;
        }
        const code = value("code") || buatIdBerikutnya("SP-", partsMaster.map((item) => item.code), 3);
        setPartsMaster((old) => [
          ...old,
          {
            code,
            name,
            category: value("category"),
            stock: Number.parseInt(value("stock"), 10) || 0,
            price: value("price") || "Rp 0",
            rak: value("rak") || "-",
          },
        ]);
        closeModal();
        showToast(`Barang ${name} ditambahkan ke katalog!`);
        return;
      }
      case "part-stock": {
        const part = partsMaster.find((item) => item.code === currentModal.code);
        const qty = Number.parseInt(value("qty"), 10) || 0;
        if (!part || qty <= 0) return;
        const no = buatIdBerikutnya("ORD-", partsOrderListRef.current.map((item) => item.no));
        const draft: PartOrder = {
          no,
          code: part.code,
          name: part.name,
          category: part.category,
          price: part.price,
          rak: part.rak,
          stock: part.stock + qty,
          rowNumber: partsMaster.findIndex((item) => item.code === part.code) + 1,
          extraCells: part.extraCells ? { ...part.extraCells } : undefined,
          supplier: value("supplier") || "Supplier Utama",
          status: "Menunggu Masuk",
        };
        partsOrderListRef.current = [...partsOrderListRef.current, draft];
        setPartsOrderList(partsOrderListRef.current);
        closeModal();
        showToast(`Order tambah +${qty} pcs masuk ke daftar bawah.`);
        return;
      }
      case "service-add": {
        const antrian = value("antrian") || buatIdBerikutnya("A-", serviceQueue.map((item) => item.antrian), 3);
        setServiceQueue((old) => [
          ...old,
          {
            antrian,
            nopol: value("nopol") || "BK 0000 XX",
            motor: value("motor") || "Motor Umum",
            keluhan: value("keluhan") || "Servis Ringan",
            mekanik: value("mekanik"),
            status: "Menunggu",
          },
        ]);
        closeModal();
        showToast(`Antrian ${antrian} (${value("nopol") || "BK 0000 XX"}) ditambahkan!`);
        return;
      }
      case "search": {
        const nextQuery = value("query");
        setQuery(nextQuery);
        resetSelection();
        closeModal();
        showToast(nextQuery ? `Menampilkan hasil filter untuk: "${nextQuery}"` : "Menampilkan semua data.");
        return;
      }
    }
  };

  const tambahKeBawah = () => {
    if (activeMain === "stok") {
      const orders = selectedBottomId
        ? partsOrderListRef.current.filter((order) => order.no === selectedBottomId)
        : partsOrderListRef.current;
      terapkanDraftRestock(orders);
      return;
    }
    if (!selectedTopId) {
      showToast("Pilih salah satu baris pada tabel atas terlebih dahulu!");
      return;
    }
    if (activeMain === "mekanik") {
      const item = mechanicsMaster.find((mechanic) => mechanic.id === selectedTopId);
      if (!item) return;
      if (mechanicsAssigned.some((assigned) => assigned.id === item.id)) {
        showToast(`${item.name} sudah bertugas di Pit!`);
        return;
      }
      const pit = buatIdBerikutnya("PIT ", mechanicsAssigned.map((assigned) => assigned.pit));
      setMechanicsAssigned((old) => [
        ...old,
        { pit, id: item.id, name: item.name, specialty: item.specialty, status: "Aktif Bertugas" },
      ]);
      showToast(`${item.name} ditempatkan di ${pit}`);
      return;
    }
    openManualForm();
  };

  const hapusBarisBawah = (id: string, message = "Item terpilih berhasil dihapus.") => {
    if (activeMain === "mekanik") {
      setMechanicsAssigned((old) => old.filter((item) => `${item.pit}-${item.id}` !== id));
    } else if (activeMain === "stok") {
      hapusDraftRestock(id);
      const remainingOrders = partsOrderListRef.current.filter((item) => item.no !== id);
      partsOrderListRef.current = remainingOrders;
      setPartsOrderList(remainingOrders);
    } else {
      setServiceHistory((old) => old.filter((item) => `${item.antrian}-${item.nopol}` !== id));
    }
    setSelectedBottomId(null);
    showToast(message);
  };

  const hapusTerpilih = () => {
    if (!selectedBottomId) {
      showToast("Pilih baris pada tabel bawah untuk dihapus.");
      return;
    }
    hapusBarisBawah(selectedBottomId);
  };

  const toggleMechanicStatus = (id: string) => {
    setMechanicsAssigned((old) =>
      old.map((item) =>
        `${item.pit}-${item.id}` === id
          ? { ...item, status: item.status === "Aktif Bertugas" ? "Sedang Istirahat" : "Aktif Bertugas" }
          : item,
      ),
    );
  };

  const selesaikanServis = (antrian: string) => {
    const item = serviceQueue.find((service) => service.antrian === antrian);
    if (!item) return;
    setServiceHistory((old) => [{ ...item, status: "Selesai" }, ...old]);
    setServiceQueue((old) => old.filter((service) => service.antrian !== antrian));
    setSelectedTopId(null);
    showToast(`Servis ${item.nopol} selesai!`);
  };

  const terapkan = () => {
    if (activeMain === "stok") {
      const orders = partsOrderListRef.current;
      if (orders.length > 0) return terapkanDraftRestock(orders);
      showToast("Pengaturan berhasil diterapkan!");
      return true;
    }
    showToast("Pengaturan berhasil diterapkan!");
    return false;
  };

  return {
    ...state,
    simpanModal,
    cloneStockRow,
    tambahBarisBaru,
    ubahRestockCell,
    hapusKolomRestock,
    tambahKeBawah,
    hapusBarisBawah,
    hapusTerpilih,
    toggleMechanicStatus,
    selesaikanServis,
    terapkan,
  };
}
