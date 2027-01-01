import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  mekanikMasterContoh,
  mekanikPitContoh,
  menuConfig,
  partMasterContoh,
  partOrderContoh,
  serviceHistoryContoh,
  serviceQueueContoh,
  type Mekanik,
  type MekanikPit,
  type Part,
  type PartOrder,
  type ServiceItem,
  type TabelbaseTabId,
} from "../../../data";
import type { ModalState } from "./tabelbase.types";

interface UseTabelbaseStateOptions {
  partsMaster?: Part[];
  onPartsMasterChange?: Dispatch<SetStateAction<Part[]>>;
  partsOrderList?: PartOrder[];
  onPartsOrderListChange?: Dispatch<SetStateAction<PartOrder[]>>;
}

/** State, filter, seleksi, dan efek Tabelbase yang dipakai bersama operasi. */
export function useTabelbaseState({
  partsMaster: controlledPartsMaster,
  onPartsMasterChange,
  partsOrderList: controlledPartsOrderList,
  onPartsOrderListChange,
}: UseTabelbaseStateOptions = {}) {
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
  const [localPartsMaster, setLocalPartsMaster] = useState<Part[]>(() => [
    ...partMasterContoh,
  ]);
  const partsMaster = controlledPartsMaster ?? localPartsMaster;
  const setPartsMaster = onPartsMasterChange ?? setLocalPartsMaster;
  const [localPartsOrderList, setLocalPartsOrderList] = useState<PartOrder[]>(() => [
    ...partOrderContoh,
  ]);
  const partsOrderList = controlledPartsOrderList ?? localPartsOrderList;
  const setPartsOrderList = onPartsOrderListChange ?? setLocalPartsOrderList;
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
      cocokPencarian(
        item.code,
        item.name,
        item.category,
        item.merk ?? "",
        item.motor ?? "",
        item.price,
        item.rak,
      ),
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
  const openSearch = () => setModal({ type: "search" });
  const quickAddStock = (code: string) => setModal({ type: "part-stock", code });
  const editMechanic = (id: string) => setModal({ type: "mechanic-edit", id });
  const selectTop = (id: string) => setSelectedTopId(id);
  const selectBottom = (id: string) => setSelectedBottomId(id);
  const pilihSide = (item: string) => setActiveSide(item);
  const pilihSub = (item: string) => setActiveSub(item);
  const cetakNota = (nopol: string) => showToast(`Mencetak nota untuk ${nopol}...`);
  const batalSeleksi = () => {
    resetSelection();
    showToast("Seleksi dibatalkan.");
  };

  return {
    activeMain,
    activeSide,
    activeSub,
    filterValue,
    query,
    selectedTopId,
    selectedBottomId,
    mechanicsMaster,
    mechanicsAssigned,
    partsMaster,
    partsOrderList,
    serviceQueue,
    serviceHistory,
    modal,
    toast,
    firstInputRef,
    config,
    filteredMechanics,
    filteredParts,
    filteredServices,
    setActiveMain,
    setActiveSide,
    setActiveSub,
    setFilterValue,
    setQuery,
    setSelectedTopId,
    setSelectedBottomId,
    setMechanicsMaster,
    setMechanicsAssigned,
    setPartsMaster,
    setPartsOrderList,
    setServiceQueue,
    setServiceHistory,
    setModal,
    pilihMainTab,
    pilihFilter,
    openManualForm,
    openSearch,
    quickAddStock,
    editMechanic,
    selectTop,
    selectBottom,
    pilihSide,
    pilihSub,
    cetakNota,
    batalSeleksi,
    closeModal,
    resetSelection,
    showToast,
  };
}
