import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
// Ikon hanya diambil melalui pintu ikon.
import {
  MechanicIcon,
  ServiceMotorIcon,
  StockBoxIcon,
  SystemMonitorIcon,
  TransactionIcon,
} from "../icons";
// Tooltip hanya diambil melalui pintu tooltip.
import { Tooltip } from "../tooltip";
// Data hanya diambil melalui pintu data.
import {
  kategoriPartForm,
  mekanikMasterContoh,
  mekanikPitContoh,
  menuConfig,
  partMasterContoh,
  partOrderContoh,
  serviceHistoryContoh,
  serviceQueueContoh,
  spesialisasiMekanikForm,
  type Mekanik,
  type MekanikPit,
  type Part,
  type PartOrder,
  type ServiceItem,
  type TabelbaseTabId,
} from "../../data";
import styles from "./TabelbasePanel.module.css";

const MAIN_TABS = [
  { id: "mekanik" as const, label: "MEKANIK", Icon: MechanicIcon },
  { id: "servis" as const, label: "SERVIS", Icon: ServiceMotorIcon },
  { id: "transaksi" as const, label: "TRANSAKSI", Icon: TransactionIcon },
  { id: "stok" as const, label: "STOK BARANG", Icon: StockBoxIcon },
  { id: "sistem" as const, label: "SISTEM", Icon: SystemMonitorIcon },
];

interface TableRowModel {
  id: string;
  cells: ReactNode[];
  selected: boolean;
  onSelect: () => void;
}

interface TableModel {
  columns: string[];
  rows: TableRowModel[];
}

interface FormRowProps {
  label: string;
  htmlFor: string;
  children: ReactNode;
}

type ModalState =
  | { type: "mechanic-add" }
  | { type: "mechanic-edit"; id: string }
  | { type: "part-add" }
  | { type: "part-stock"; code: string }
  | { type: "service-add" }
  | { type: "search" };

function FormRow({ label, htmlFor, children }: FormRowProps) {
  return (
    <div className={styles.formRow}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}

function buatIdBerikutnya(prefix: string, ids: string[], digits = 2) {
  const nomorTertinggi = ids.reduce((tertinggi, id) => {
    const match = id.match(/(\d+)$/);
    return match ? Math.max(tertinggi, Number(match[1])) : tertinggi;
  }, 0);
  return `${prefix}${String(nomorTertinggi + 1).padStart(digits, "0")}`;
}

function DataTable({ model, isTop = false }: { model: TableModel; isTop?: boolean }) {
  // Tabel atas tetap enam baris; tabel bawah menampilkan empat baris
  // dan menyimpan data lainnya di dalam scroll vertikal native.
  const minimumRows = isTop ? 6 : 4;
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

  return (
    <div className={`${styles.tableBox} ${isTop ? styles.tableBoxTop : styles.tableBoxBottom}`}>
      <div className={styles.tableScrollX}>
        <table className={styles.dvrTable}>
          <thead>
            <tr>
              {model.columns.map((label, index) => (
                <th key={`${label}-${index}`} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.max(minimumRows, model.rows.length) }, (_, rowIndex) => {
              const row = model.rows[rowIndex];
              if (!row) {
                return (
                  <tr key={`empty-${rowIndex}`} aria-hidden="true">
                    {model.columns.map((_, cellIndex) => (
                      <td key={cellIndex} />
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
                    <td key={cellIndex}>{cell}</td>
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

/**
 * TabelbasePanel — susunan dan isi mengikuti HTML Tabelbase.
 * Hanya warna/effect yang disesuaikan dengan fondasi repo.
 */
export function TabelbasePanel() {
  const [activeMain, setActiveMain] = useState<TabelbaseTabId>("mekanik");
  const [activeSide, setActiveSide] = useState(menuConfig.mekanik.sideItems[0]);
  const [activeSub, setActiveSub] = useState(menuConfig.mekanik.subTabs[0]);
  const [filterValue, setFilterValue] = useState("ALL");
  const [query, setQuery] = useState("");
  const [selectedTopId, setSelectedTopId] = useState<string | null>(null);
  const [selectedBottomId, setSelectedBottomId] = useState<string | null>(null);

  const [mechanicsMaster, setMechanicsMaster] = useState<Mekanik[]>(() => [
    ...mekanikMasterContoh,
  ]);
  const [mechanicsAssigned, setMechanicsAssigned] = useState<MekanikPit[]>(() => [
    ...mekanikPitContoh,
  ]);
  const [partsMaster, setPartsMaster] = useState<Part[]>(() => [
    ...partMasterContoh,
  ]);
  const [partsOrderList, setPartsOrderList] = useState<PartOrder[]>(() => [
    ...partOrderContoh,
  ]);
  const [serviceQueue, setServiceQueue] = useState<ServiceItem[]>(() => [
    ...serviceQueueContoh,
  ]);
  const [serviceHistory, setServiceHistory] = useState<ServiceItem[]>(() => [
    ...serviceHistoryContoh,
  ]);

  const [modal, setModal] = useState<ModalState | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const toastCounterRef = useRef(0);

  const config = menuConfig[activeMain];
  const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");
  const cocokPencarian = (...values: Array<string | number>) =>
    !normalizedQuery ||
    values.some((value) =>
      String(value).toLocaleLowerCase("id-ID").includes(normalizedQuery),
    );

  const filteredMechanics = mechanicsMaster.filter(
    (item) =>
      (filterValue === "ALL" || item.specialty === filterValue) &&
      cocokPencarian(item.id, item.name, item.specialty, item.phone, item.shift),
  );
  const filteredParts = partsMaster.filter(
    (item) =>
      (filterValue === "ALL" || item.category === filterValue) &&
      cocokPencarian(item.code, item.name, item.category, item.price, item.rak),
  );
  const filteredServices = serviceQueue.filter(
    (item) =>
      (filterValue === "ALL" || item.status === filterValue) &&
      cocokPencarian(item.antrian, item.nopol, item.motor, item.keluhan, item.mekanik),
  );

  useEffect(() => {
    if (modal) firstInputRef.current?.focus();
  }, [modal]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!modal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModal(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modal]);

  const showToast = (message: string) => {
    toastCounterRef.current += 1;
    setToast({ id: toastCounterRef.current, message });
  };
  const closeModal = () => setModal(null);
  const resetSelection = () => {
    setSelectedTopId(null);
    setSelectedBottomId(null);
  };

  const pilihMainTab = (id: TabelbaseTabId) => {
    setActiveMain(id);
    setActiveSide(menuConfig[id].sideItems[0]);
    setActiveSub(menuConfig[id].subTabs[0]);
    setFilterValue("ALL");
    setQuery("");
    resetSelection();
    setModal(null);
  };

  const pilihFilter = (value: string) => {
    setFilterValue(value);
    setQuery("");
    resetSelection();
  };

  const openManualForm = () => {
    if (activeMain === "mekanik") setModal({ type: "mechanic-add" });
    else if (activeMain === "stok") setModal({ type: "part-add" });
    else setModal({ type: "service-add" });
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
        const no = buatIdBerikutnya("ORD-", partsOrderList.map((item) => item.no));
        setPartsOrderList((old) => [
          ...old,
          {
            no,
            code: part.code,
            name: part.name,
            qtyAdd: qty,
            supplier: value("supplier") || "Supplier Utama",
            status: "Menunggu Masuk",
          },
        ]);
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

  const quickAddStock = (code: string) => setModal({ type: "part-stock", code });

  const tambahKeBawah = () => {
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
    if (activeMain === "stok") {
      const item = partsMaster.find((part) => part.code === selectedTopId);
      if (item) quickAddStock(item.code);
      return;
    }
    openManualForm();
  };

  const hapusBarisBawah = (id: string, message = "Item terpilih berhasil dihapus.") => {
    if (activeMain === "mekanik") {
      setMechanicsAssigned((old) => old.filter((item) => `${item.pit}-${item.id}` !== id));
    } else if (activeMain === "stok") {
      setPartsOrderList((old) => old.filter((item) => item.no !== id));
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

  const konfirmasiRestock = (no: string) => {
    const order = partsOrderList.find((item) => item.no === no);
    if (!order) return;
    setPartsMaster((old) =>
      old.map((part) =>
        part.code === order.code ? { ...part, stock: part.stock + order.qtyAdd } : part,
      ),
    );
    setPartsOrderList((old) => old.filter((item) => item.no !== no));
    setSelectedBottomId(null);
    showToast(`Stok ${order.name} bertambah +${order.qtyAdd} pcs!`);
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
    if (activeMain === "stok" && partsOrderList.length > 0) {
      const jumlah = new Map<string, number>();
      partsOrderList.forEach((order) => {
        jumlah.set(order.code, (jumlah.get(order.code) ?? 0) + order.qtyAdd);
      });
      setPartsMaster((old) =>
        old.map((part) => ({ ...part, stock: part.stock + (jumlah.get(part.code) ?? 0) })),
      );
      setPartsOrderList([]);
      setSelectedBottomId(null);
      showToast("Seluruh penambahan stok barang telah diterapkan!");
      return;
    }
    showToast("Pengaturan berhasil diterapkan!");
  };

  const aksiTabel = (label: string, onClick: () => void) => {
    const isDelete = label === "✕";
    const button = (
      <button
        type="button"
        className={isDelete ? styles.tblDel : styles.tblAction}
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
  };

  const statusBadge = (status: string, ready = false) => (
    <span className={`${styles.statusBadge} ${ready ? styles.statusReady : styles.statusBusy}`}>
      {status}
    </span>
  );

  const models = (() => {
    if (activeMain === "mekanik") {
      return {
        top: {
          columns: ["No", "Edit", "ID Mekanik", "Nama Mekanik", "Spesialisasi", "No. HP", "Shift"],
          rows: filteredMechanics.map((item, index) => ({
            id: item.id,
            selected: selectedTopId === item.id,
            onSelect: () => setSelectedTopId(item.id),
            cells: [
              index + 1,
              aksiTabel("Ubah", () => setModal({ type: "mechanic-edit", id: item.id })),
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
              onSelect: () => setSelectedBottomId(id),
              cells: [
                index + 1,
                item.pit,
                aksiTabel("Ganti Status", () => toggleMechanicStatus(id)),
                aksiTabel("✕", () => hapusBarisBawah(id, "Mekanik dihapus dari daftar Pit.")),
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
      return {
        top: {
          columns: ["No", "Edit", "Kode Part", "Nama Sparepart / Barang", "Kategori", "Stok", "Harga Jual", "Rak"],
          rows: filteredParts.map((item, index) => ({
            id: item.code,
            selected: selectedTopId === item.code,
            onSelect: () => setSelectedTopId(item.code),
            cells: [
              index + 1,
              aksiTabel("+Stok", () => quickAddStock(item.code)),
              item.code,
              item.name,
              item.category,
              item.stock <= 10 ? <strong className={styles.lowStock}>{item.stock} pcs</strong> : `${item.stock} pcs`,
              item.price,
              item.rak,
            ],
          })),
        },
        bottom: {
          columns: ["No", "No. Order", "Terima", "Hapus", "Status", "Kode Part", "Nama Barang", "Jumlah Tambah"],
          rows: partsOrderList.map((item, index) => ({
            id: item.no,
            selected: selectedBottomId === item.no,
            onSelect: () => setSelectedBottomId(item.no),
            cells: [
              index + 1,
              item.no,
              aksiTabel("Konfirmasi Masuk", () => konfirmasiRestock(item.no)),
              aksiTabel("✕", () => hapusBarisBawah(item.no, "Daftar restock dihapus.")),
              statusBadge(item.status),
              item.code,
              item.name,
              `+${item.qtyAdd} pcs`,
            ],
          })),
        },
      };
    }

    return {
      top: {
        columns: ["No", "Aksi", "No. Antrian", "No. Polisi", "Tipe Motor", "Keluhan / Servis", "Mekanik"],
        rows: filteredServices.map((item, index) => ({
          id: item.antrian,
          selected: selectedTopId === item.antrian,
          onSelect: () => setSelectedTopId(item.antrian),
          cells: [
            index + 1,
            aksiTabel("Selesai", () => selesaikanServis(item.antrian)),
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
            onSelect: () => setSelectedBottomId(id),
            cells: [
              index + 1,
              item.antrian,
              aksiTabel("Cetak", () => showToast(`Mencetak nota untuk ${item.nopol}...`)),
              aksiTabel("✕", () => hapusBarisBawah(id, "Riwayat servis dihapus.")),
              statusBadge(item.status, true),
              item.nopol,
              item.motor,
              item.mekanik,
            ],
          };
        }),
      },
    };
  })();

  const primaryLabel = activeMain === "mekanik" ? "Cari Mekanik" : activeMain === "stok" ? "Cari Barang" : "Cari Data";
  const addBottomLabel = activeMain === "mekanik" ? "Tugaskan ke Pit" : activeMain === "stok" ? "Tambah Stok" : "Tambah";
  const manualLabel = activeMain === "mekanik" ? "Daftar Mekanik Baru" : activeMain === "stok" ? "Input Barang Baru" : "Tambah Manual";

  const modalTitle = (() => {
    if (!modal) return "";
    switch (modal.type) {
      case "mechanic-add":
        return "Pendaftaran Mekanik Baru";
      case "mechanic-edit":
        return `Ubah Data Mekanik (${modal.id})`;
      case "part-add":
        return "Tambah Master Stok Barang Baru";
      case "part-stock":
        return `Tambah Stok: ${partsMaster.find((item) => item.code === modal.code)?.name ?? modal.code}`;
      case "service-add":
        return "Input Antrian Servis Motor";
      case "search":
        return "Pencarian Cepat Data Bengkel";
    }
  })();

  const renderModalFields = () => {
    const currentModal = modal;
    if (!currentModal) return null;
    switch (currentModal.type) {
      case "mechanic-add":
        return (
          <>
            <FormRow label="ID Mekanik" htmlFor="inpMechId">
              <input ref={firstInputRef} id="inpMechId" name="id" className={styles.dvrInput} defaultValue={buatIdBerikutnya("MK-", mechanicsMaster.map((item) => item.id))} />
            </FormRow>
            <FormRow label="Nama Lengkap Mekanik" htmlFor="inpMechName">
              <input id="inpMechName" name="name" className={styles.dvrInput} placeholder="Contoh: Hendra Wijaya" required />
            </FormRow>
            <FormRow label="Spesialisasi" htmlFor="inpMechSpec">
              <select id="inpMechSpec" name="specialty" className={styles.dvrSelect} defaultValue="Mesin & Bore Up">
                {spesialisasiMekanikForm.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </FormRow>
            <FormRow label="Nomor HP / WhatsApp" htmlFor="inpMechPhone">
              <input id="inpMechPhone" name="phone" className={styles.dvrInput} placeholder="0812-xxxx-xxxx" />
            </FormRow>
            <FormRow label="Shift Kerja" htmlFor="inpMechShift">
              <select id="inpMechShift" name="shift" className={styles.dvrSelect} defaultValue="Pagi">
                <option value="Pagi">Pagi (08:00 - 16:00)</option>
                <option value="Siang">Siang (12:00 - 20:00)</option>
              </select>
            </FormRow>
          </>
        );
      case "mechanic-edit": {
        const item = mechanicsMaster.find((mechanic) => mechanic.id === currentModal.id);
        if (!item) return null;
        return (
          <>
            <FormRow label="Nama Lengkap Mekanik" htmlFor="editMechName">
              <input ref={firstInputRef} id="editMechName" name="name" className={styles.dvrInput} defaultValue={item.name} required />
            </FormRow>
            <FormRow label="Spesialisasi" htmlFor="editMechSpec">
              <input id="editMechSpec" name="specialty" className={styles.dvrInput} defaultValue={item.specialty} />
            </FormRow>
            <FormRow label="No. HP" htmlFor="editMechPhone">
              <input id="editMechPhone" name="phone" className={styles.dvrInput} defaultValue={item.phone} />
            </FormRow>
          </>
        );
      }
      case "part-add":
        return (
          <>
            <FormRow label="Kode Sparepart" htmlFor="inpPartCode">
              <input ref={firstInputRef} id="inpPartCode" name="code" className={styles.dvrInput} defaultValue={buatIdBerikutnya("SP-", partsMaster.map((item) => item.code), 3)} />
            </FormRow>
            <FormRow label="Nama Sparepart / Oli" htmlFor="inpPartName">
              <input id="inpPartName" name="name" className={styles.dvrInput} placeholder="Contoh: Kampas Ganda NMAX" required />
            </FormRow>
            <FormRow label="Kategori" htmlFor="inpPartCat">
              <select id="inpPartCat" name="category" className={styles.dvrSelect} defaultValue="Oli & Pelumas">
                {kategoriPartForm.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </FormRow>
            <FormRow label="Stok Awal (pcs)" htmlFor="inpPartStock">
              <input id="inpPartStock" name="stock" type="number" className={styles.dvrInput} defaultValue="10" min="1" />
            </FormRow>
            <FormRow label="Harga Jual" htmlFor="inpPartPrice">
              <input id="inpPartPrice" name="price" className={styles.dvrInput} placeholder="Rp 75.000" />
            </FormRow>
            <FormRow label="Lokasi Rak" htmlFor="inpPartRak">
              <input id="inpPartRak" name="rak" className={styles.dvrInput} defaultValue="B-01" />
            </FormRow>
          </>
        );
      case "part-stock": {
        const part = partsMaster.find((item) => item.code === currentModal.code);
        if (!part) return null;
        return (
          <>
            <div className={styles.formRow}>
              <label>Stok Saat Ini: <b>{part.stock} pcs</b></label>
            </div>
            <FormRow label="Jumlah Barang Masuk (pcs)" htmlFor="inpQtyAdd">
              <input ref={firstInputRef} id="inpQtyAdd" name="qty" type="number" className={styles.dvrInput} defaultValue="10" min="1" />
            </FormRow>
            <FormRow label="Supplier / Keterangan" htmlFor="inpSupplier">
              <input id="inpSupplier" name="supplier" className={styles.dvrInput} defaultValue="Supplier Utama" />
            </FormRow>
          </>
        );
      }
      case "service-add":
        return (
          <>
            <FormRow label="No. Antrian" htmlFor="inpSrvNo">
              <input ref={firstInputRef} id="inpSrvNo" name="antrian" className={styles.dvrInput} defaultValue={buatIdBerikutnya("A-", serviceQueue.map((item) => item.antrian), 3)} />
            </FormRow>
            <FormRow label="Nomor Polisi (Plat)" htmlFor="inpSrvPol">
              <input id="inpSrvPol" name="nopol" className={styles.dvrInput} placeholder="BK 1234 XX" />
            </FormRow>
            <FormRow label="Tipe Motor" htmlFor="inpSrvMotor">
              <input id="inpSrvMotor" name="motor" className={styles.dvrInput} placeholder="Honda PCX 160" />
            </FormRow>
            <FormRow label="Keluhan / Jenis Servis" htmlFor="inpSrvKeluhan">
              <input id="inpSrvKeluhan" name="keluhan" className={styles.dvrInput} placeholder="Ganti Oli & Cek Injeksi" />
            </FormRow>
            <FormRow label="Pilih Mekanik" htmlFor="inpSrvMech">
              <select id="inpSrvMech" name="mekanik" className={styles.dvrSelect}>
                {mechanicsMaster.map((item) => (
                  <option key={item.id} value={item.name}>{item.name} ({item.specialty})</option>
                ))}
              </select>
            </FormRow>
          </>
        );
      case "search":
        return (
          <FormRow label="Masukkan Kata Kunci (Nama Mekanik / Nama Barang / Kode)" htmlFor="searchQueryInput">
            <input ref={firstInputRef} id="searchQueryInput" name="query" className={styles.dvrInput} placeholder="Ketik kata kunci..." defaultValue={query} />
          </FormRow>
        );
    }
  };

  return (
    <main className={styles.tabelbasePage} aria-label="Tabelbase bengkel">
      <div className={styles.nvrWindow}>
        <nav className={styles.mainNav} aria-label="Navigasi Tabelbase">
          {MAIN_TABS.map((tab) => {
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`${styles.mainTab} ${activeMain === tab.id ? styles.mainTabActive : ""}`}
                aria-pressed={activeMain === tab.id}
                onClick={() => pilihMainTab(tab.id)}
              >
                <Icon />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
        <div className={styles.workspace}>
          <aside className={styles.sidebar} aria-label="Menu Tabelbase">
            {config.sideItems.map((item) => (
              <button
                key={item}
                type="button"
                className={`${styles.sideItem} ${activeSide === item ? styles.sideItemActive : ""}`}
                aria-pressed={activeSide === item}
                onClick={() => setActiveSide(item)}
              >
                {item}
              </button>
            ))}
          </aside>
          <section className={styles.contentArea} aria-label="Konten Tabelbase">
            <div className={styles.innerFrame}>
              <div className={styles.subTabs} role="tablist" aria-label="Sub-tab Tabelbase">
                {config.subTabs.map((subTab) => (
                  <button
                    key={subTab}
                    type="button"
                    role="tab"
                    aria-selected={activeSub === subTab}
                    className={`${styles.subTab} ${activeSub === subTab ? styles.subTabActive : ""}`}
                    onClick={() => setActiveSub(subTab)}
                  >
                    {subTab}
                  </button>
                ))}
              </div>

              <DataTable model={models.top} isTop />

              <div className={styles.midControls}>
                <div className={styles.btnGroupLeft}>
                  <button type="button" className={styles.dvrBtn} onClick={() => setModal({ type: "search" })}>
                    {primaryLabel}
                  </button>
                  <button type="button" className={styles.dvrBtn} onClick={tambahKeBawah}>
                    {addBottomLabel}
                  </button>
                </div>
                <label className={styles.filterBox}>
                  <span>Display Filter</span>
                  <select className={`${styles.dvrSelect} ${styles.filterSelectInput}`} value={filterValue} onChange={(event) => pilihFilter(event.target.value)} aria-label="Filter data">
                    {config.filters.map((filter) => (
                      <option key={filter.val} value={filter.val}>{filter.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className={styles.sectionDivider}>{config.bottomTitle}</div>
              <DataTable model={models.bottom} />

              <div className={styles.bottomControls}>
                <div className={styles.btnGroupLeft}>
                  <button type="button" className={styles.dvrBtn} onClick={hapusTerpilih}>Hapus</button>
                  <button type="button" className={styles.dvrBtn} onClick={openManualForm}>{manualLabel}</button>
                </div>
                <div className={styles.btnGroupLeft}>
                  <button type="button" className={styles.dvrBtn} onClick={() => showToast("Perubahan disimpan sementara di state panel.")}>Simpan</button>
                  <button
                    type="button"
                    className={styles.dvrBtn}
                    onClick={() => {
                      resetSelection();
                      showToast("Seleksi dibatalkan.");
                    }}
                  >
                    Batal
                  </button>
                  <button type="button" className={styles.dvrBtn} onClick={terapkan}>Terapkan</button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {modal && (
        <div
          className={`${styles.modalOverlay} ${styles.modalOverlayOpen}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className={styles.modalBox} role="dialog" aria-modal="true" aria-labelledby="modalTitle">
            <div className={styles.modalHeader}>
              <span id="modalTitle">{modalTitle}</span>
              <Tooltip label="Tutup dialog" side="bottom" align="end">
                <button type="button" className={styles.modalClose} aria-label="Tutup dialog" onClick={closeModal}>
                  ✕
                </button>
              </Tooltip>
            </div>
            <form className={styles.modalForm} onSubmit={simpanModal}>
              <div className={styles.modalBody}>{renderModalFields()}</div>
              <div className={styles.modalFooter}>
                <button type="submit" className={styles.dvrBtn}>Simpan</button>
                <button type="button" className={styles.dvrBtn} onClick={closeModal}>Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div key={toast.id} className={styles.toastMsg} role="status" aria-live="polite">
          {toast.message}
        </div>
      )}
    </main>
  );
}
