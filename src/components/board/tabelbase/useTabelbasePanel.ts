import type { FormEvent } from "react";
import { useTabelbaseState } from "./useTabelbaseState";
import { buatIdBerikutnya } from "./tabelbase.utils";

/** Operasi bisnis Tabelbase di atas state dan efek yang terpisah. */
export function useTabelbasePanel() {
  const state = useTabelbaseState();
  const {
    activeMain,
    mechanicsMaster,
    mechanicsAssigned,
    partsMaster,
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
    quickAddStock,
    closeModal,
    resetSelection,
    showToast,
  } = state;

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

  return {
    ...state,
    simpanModal,
    tambahKeBawah,
    hapusBarisBawah,
    hapusTerpilih,
    toggleMechanicStatus,
    konfirmasiRestock,
    selesaikanServis,
    terapkan,
  };
}
