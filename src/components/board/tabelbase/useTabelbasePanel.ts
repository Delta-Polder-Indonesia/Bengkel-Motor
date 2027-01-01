import {
  useEffect,
  useRef,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import {
  indeksAreaKerja,
  kolomBeranda,
  type BerandaColumn,
  type Part,
  type PartOrder,
} from "../../../data";
import { useTabelbaseState } from "./useTabelbaseState";
import type { RestockCellChange, RestockColumnSnapshot } from "./tabelbase.types";
import { buatIdBerikutnya } from "./tabelbase.utils";

/** Hasil penyusunan tabel atas dari draft area kerja. */
interface HasilSusun {
  parts: Part[];
  sisaOrders: PartOrder[];
  diterapkan: number;
  dibuang: number;
  rowKeysDikonsumsi: string[];
  /** Alasan tidak ada draft yang bisa diterapkan. */
  pesanKosong?: string;
}

type RestockPartChanges = Partial<
  Pick<Part, "code" | "name" | "merk" | "motor" | "category" | "price" | "rak">
>;

interface UseTabelbasePanelOptions {
  partsMaster?: Part[];
  onPartsMasterChange?: Dispatch<SetStateAction<Part[]>>;
  partsOrderList?: PartOrder[];
  onPartsOrderListChange?: Dispatch<SetStateAction<PartOrder[]>>;
  /** Penerbitan tabel atas Stock Barang ke halaman Beranda. */
  onTerbitkanBeranda?: (parts: Part[], columns: BerandaColumn[]) => void;
  /** Draft sel area kerja; disimpan di App agar bertahan saat pindah menu. */
  draftSel?: Record<string, RestockCellChange>;
  onDraftSelChange?: (next: Record<string, RestockCellChange>) => void;
}

/** Operasi bisnis Tabelbase di atas state dan efek yang terpisah. */
export function useTabelbasePanel({
  partsMaster: controlledPartsMaster,
  onPartsMasterChange,
  partsOrderList: controlledPartsOrderList,
  onPartsOrderListChange,
  onTerbitkanBeranda,
  draftSel: draftSelAwal,
  onDraftSelChange,
}: UseTabelbasePanelOptions = {}) {
  const state = useTabelbaseState({
    partsMaster: controlledPartsMaster,
    onPartsMasterChange,
    partsOrderList: controlledPartsOrderList,
    onPartsOrderListChange,
  });
  // Draft sel disimpan di ref agar aksi Apply selalu membaca nilai terbaru,
  // termasuk saat blur dan klik tombol terjadi berurutan. Nilai awalnya
  // diambil dari App supaya draft tetap hidup saat panel dibuka ulang.
  const restockCellChangesRef = useRef<Record<string, RestockCellChange>>({
    ...(draftSelAwal ?? {}),
  });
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

  /** Menulis draft sel ke ref sekaligus memberi tahu App. */
  const setDraftSel = (next: Record<string, RestockCellChange>) => {
    restockCellChangesRef.current = next;
    onDraftSelChange?.(next);
  };

  const ubahRestockCell = (change: RestockCellChange) => {
    setDraftSel({
      ...restockCellChangesRef.current,
      [change.key]: change,
    });
  };

  const hapusKolomRestock = (columnId: string) => {
    const next = { ...restockCellChangesRef.current };
    Object.entries(next).forEach(([key, change]) => {
      if (change.columnId === columnId) delete next[key];
    });
    setDraftSel(next);
  };

  const hapusDraftRestock = (rowKey: string) => {
    const next = { ...restockCellChangesRef.current };
    Object.entries(next).forEach(([key, change]) => {
      if (change.rowKey === rowKey) delete next[key];
    });
    setDraftSel(next);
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

    // Indeks mengikuti skema area kerja bawah yang sama dengan tabel atas:
    // No, Kode Part, Nama Sparepart, Merk, Tipe Motor, Kategori, Stok,
    // Harga Jual, Rak. Kolom No tidak menghasilkan perubahan data.
    setChange("code", valueFor(indeksAreaKerja("code")));
    setChange("name", valueFor(indeksAreaKerja("name")));
    setChange("merk", valueFor(indeksAreaKerja("merk")));
    setChange("motor", valueFor(indeksAreaKerja("motor")));
    setChange("category", valueFor(indeksAreaKerja("category")));
    setChange("price", valueFor(indeksAreaKerja("price")));
    setChange("rak", valueFor(indeksAreaKerja("rak")));

    const baseStock = part?.stock ?? order.stock ?? 0;
    const stockValue = valueFor(indeksAreaKerja("stock"));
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

  /**
   * Menyusun tabel atas baru dari draft area kerja tanpa menyentuh state.
   * Aksi Tambah Stok dan Terapkan memakai hasil yang sama, sehingga Terapkan
   * selalu menerbitkan data terbaru termasuk draft yang belum di-push.
   */
  const susunTabelAtas = (orders: PartOrder[]): HasilSusun => {
    const emptyRowKeys = Array.from(new Set(
      Object.values(restockCellChangesRef.current)
        .map((change) => change.rowKey)
        .filter((rowKey) => rowKey.startsWith("empty-")),
    ));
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
    const tanpaPerubahan = (pesanKosong: string, dibuang = 0): HasilSusun => ({
      parts: partsMaster,
      sisaOrders: partsOrderListRef.current,
      diterapkan: 0,
      dibuang,
      rowKeysDikonsumsi: [],
      pesanKosong,
    });
    if (allOrders.length === 0) {
      return tanpaPerubahan("Tidak ada draft di area kerja. Edit sel atau tambah baris dulu.");
    }

    const drafts = allOrders.map((order) => {
      // Draft baris kosong dibaca dengan pemetaan sourceIndex yang sama;
      // barang tidak ditemukan untuk baris baru sehingga basisnya kosong.
      const draft = bacaDraftRestock(order, partsMaster.find((part) => part.code === order.code));
      const changes = { ...draft.changes };
      Object.entries(changes).forEach(([key, value]) => {
        if (typeof value === "string") {
          (changes as Record<string, string>)[key] = value.trim();
        }
      });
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
      return tanpaPerubahan(
        "Draft tidak valid: kode dan nama wajib diisi, stok tidak boleh negatif, kode tidak boleh bentrok.",
        allOrders.length,
      );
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
      category: draft.changes.category ?? order.category ?? "Lainnya",
      stock: draft.stock,
      price: draft.changes.price ?? order.price ?? "Rp 0",
      rak: draft.changes.rak ?? order.rak ?? "-",
      merk: draft.changes.merk ?? order.merk,
      motor: draft.changes.motor ?? order.motor,
      extraCells: { ...order.extraCells, ...draft.extraCells },
    }));
    const parts: Part[] = [
      ...partsMaster.map((part) => {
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
    ];

    const appliedIds = new Set(validDrafts.map(({ order }) => order.no));
    const remainingOrders = partsOrderListRef.current.filter((order) => !appliedIds.has(order.no));
    return {
      parts,
      sisaOrders: remainingOrders,
      diterapkan: validDrafts.length,
      dibuang: allOrders.length - validDrafts.length,
      // Draft yang sudah masuk tabel atas dan draft baris kosong sama-sama
      // dikonsumsi agar tidak tersisa sebagai data hantu.
      rowKeysDikonsumsi: [
        ...validDrafts.map(({ order }) => order.no),
        ...emptyRowKeys,
      ],
    };
  };

  /** Menyimpan hasil susunan ke tabel atas dan membersihkan draft terkait. */
  const teruskanDraftKeTabelAtas = (orders: PartOrder[]): HasilSusun => {
    const hasil = susunTabelAtas(orders);
    if (hasil.diterapkan === 0) return hasil;
    setPartsMaster(hasil.parts);
    partsOrderListRef.current = hasil.sisaOrders;
    setPartsOrderList(hasil.sisaOrders);
    hasil.rowKeysDikonsumsi.forEach((rowKey) => hapusDraftRestock(rowKey));
    setSelectedBottomId(null);
    return hasil;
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

  /** Tambah Stok: seluruh perubahan area kerja masuk ke tabel atas. */
  const tambahKeBawah = (): number => {
    if (activeMain === "stok") {
      const hasil = teruskanDraftKeTabelAtas(partsOrderListRef.current);
      if (hasil.diterapkan === 0) {
        showToast(hasil.pesanKosong ?? "Tidak ada draft yang bisa diterapkan.");
        return 0;
      }
      showToast(
        hasil.dibuang > 0
          ? `${hasil.diterapkan} draft masuk ke tabel atas; ${hasil.dibuang} draft dibuang karena kode/nama kosong, stok negatif, atau kode bentrok. Tekan Terapkan untuk mengirim ke Beranda.`
          : `${hasil.diterapkan} draft masuk ke tabel atas. Tekan Terapkan untuk mengirim ke Beranda.`,
      );
      return hasil.diterapkan;
    }
    if (!selectedTopId) {
      showToast("Pilih salah satu baris pada tabel atas terlebih dahulu!");
      return 0;
    }
    if (activeMain === "mekanik") {
      const item = mechanicsMaster.find((mechanic) => mechanic.id === selectedTopId);
      if (!item) return 0;
      if (mechanicsAssigned.some((assigned) => assigned.id === item.id)) {
        showToast(`${item.name} sudah bertugas di Pit!`);
        return 0;
      }
      const pit = buatIdBerikutnya("PIT ", mechanicsAssigned.map((assigned) => assigned.pit));
      setMechanicsAssigned((old) => [
        ...old,
        { pit, id: item.id, name: item.name, specialty: item.specialty, status: "Aktif Bertugas" },
      ]);
      showToast(`${item.name} ditempatkan di ${pit}`);
      return 0;
    }
    openManualForm();
    return 0;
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

  /** Batal: bersihkan seluruh draft area kerja (baris dan edit sel). */
  const bersihkanDraftAreaKerja = () => {
    setDraftSel({});
    partsOrderListRef.current = [];
    setPartsOrderList([]);
    setSelectedBottomId(null);
    setSelectedTopId(null);
  };

  /** Jumlah draft area kerja yang belum masuk tabel atas. */
  const hitungDraftTertunda = () => {
    const barisKosong = new Set(
      Object.values(restockCellChangesRef.current)
        .map((change) => change.rowKey)
        .filter((rowKey) => rowKey.startsWith("empty-")),
    );
    return partsOrderListRef.current.length + barisKosong.size;
  };

  /**
   * Terapkan hanya menerbitkan tabel atas ke Beranda. Draft area kerja tidak
   * pernah ikut di-commit di sini: alurnya tabel bawah -> Tambah Stok ->
   * tabel atas (review) -> Terapkan -> Beranda.
   */
  const terapkan = (
    skemaAreaKerja: RestockColumnSnapshot[] = [],
  ): { diterbitkan: number; draftDikonsumsi: number } => {
    if (activeMain !== "stok") {
      showToast("Tab ini belum punya penerbitan data. Beralih ke STOK BARANG untuk mengirim ke Beranda.");
      return { diterbitkan: 0, draftDikonsumsi: 0 };
    }

    const tertunda = hitungDraftTertunda();
    if (tertunda > 0) {
      showToast(
        `${tertunda} draft masih di area kerja dan belum masuk tabel atas. Tekan Tambah Stok dulu, review tabel atas, lalu Terapkan.`,
      );
      return { diterbitkan: 0, draftDikonsumsi: 0 };
    }

    if (partsMaster.length === 0) {
      showToast("Tabel atas masih kosong. Tambah Stok dulu agar ada data yang diterbitkan.");
      return { diterbitkan: 0, draftDikonsumsi: 0 };
    }

    const kolomTambahan = skemaAreaKerja
      .filter((kolom) => kolom.sourceIndex === null)
      .map((kolom) => ({ id: kolom.id, title: kolom.title }));
    onTerbitkanBeranda?.(partsMaster, kolomBeranda(kolomTambahan));
    showToast(`${partsMaster.length} barang tabel atas diterbitkan ke Beranda.`);
    return { diterbitkan: partsMaster.length, draftDikonsumsi: 0 };
  };

  /**
   * Simpan: membekukan nilai sel area kerja ke baris draft (tanpa menaikkan ke
   * tabel atas) lalu menyerahkan keadaan modul untuk disimpan di memori
   * browser. Tidak ada data yang diterbitkan ke Beranda di sini.
   */
  const bekukanDraftAreaKerja = (): { orders: PartOrder[]; dibuang: number } => {
    const emptyRowKeys = Array.from(new Set(
      Object.values(restockCellChangesRef.current)
        .map((change) => change.rowKey)
        .filter((rowKey) => rowKey.startsWith("empty-")),
    ));
    const hasil: PartOrder[] = partsOrderListRef.current.map((order) => {
      const draft = bacaDraftRestock(order, partsMaster.find((part) => part.code === order.code));
      const changes = draft.changes;
      return {
        ...order,
        code: (changes.code ?? order.code).trim(),
        name: (changes.name ?? order.name).trim(),
        merk: changes.merk ?? order.merk,
        motor: changes.motor ?? order.motor,
        category: changes.category ?? order.category,
        price: changes.price ?? order.price,
        rak: changes.rak ?? order.rak,
        stock: draft.stock,
        // Nilai stok sudah absolut setelah dibekukan.
        qtyAdd: undefined,
        extraCells: { ...order.extraCells, ...draft.extraCells },
      };
    });

    let dibuang = 0;
    let nomorTerakhir = partsOrderListRef.current.map((order) => order.no);
    emptyRowKeys.forEach((rowKey) => {
      const draft = bacaDraftRestock(
        { no: rowKey, code: "", name: "", isNew: true, supplier: "Supplier Utama", status: "Menunggu Masuk" },
        undefined,
      );
      const code = (draft.changes.code ?? "").trim();
      const name = (draft.changes.name ?? "").trim();
      if (!code || !name || draft.stock < 0) {
        dibuang += 1;
        return;
      }
      const no = buatIdBerikutnya("ORD-", nomorTerakhir);
      nomorTerakhir = [...nomorTerakhir, no];
      hasil.push({
        no,
        code,
        name,
        merk: draft.changes.merk,
        motor: draft.changes.motor,
        category: draft.changes.category,
        price: draft.changes.price,
        rak: draft.changes.rak,
        stock: draft.stock,
        rowNumber: undefined,
        isNew: true,
        supplier: "Supplier Utama",
        status: "Menunggu Masuk",
        extraCells: Object.keys(draft.extraCells).length > 0 ? { ...draft.extraCells } : undefined,
      });
    });

    setDraftSel({});
    partsOrderListRef.current = hasil;
    setPartsOrderList(hasil);
    return { orders: hasil, dibuang };
  };

  return {
    ...state,
    simpanModal,
    bekukanDraftAreaKerja,
    bersihkanDraftAreaKerja,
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
