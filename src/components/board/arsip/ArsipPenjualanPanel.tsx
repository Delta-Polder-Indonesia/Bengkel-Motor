import { useCallback, useEffect, useState } from "react";
import {
  arsipPenjualanContoh,
  gabungArsip,
  tanggalHariIni,
  type ArsipTransaksi,
} from "../../../data";
import { ArsipChart } from "./ArsipChart";
import { ArsipSalesTable } from "./ArsipSalesTable";
import { ArsipSidebar } from "./ArsipSidebar";
import { ArsipTopBar } from "./ArsipTopBar";
import {
  MONTHS_FULL,
  pad,
  type ArchiveState,
} from "./arsip.utils";
import styles from "./ArsipPenjualanPanel.module.css";

interface ArsipPenjualanPanelProps {
  /** Entri arsip hasil transaksi Kasir, sudah tersimpan di memori browser. */
  arsipKasir?: ArsipTransaksi[];
}

const [tahunHariIni, bulanHariIni] = tanggalHariIni().split("-").map(Number);

/**
 * Panel arsip penjualan yang dipetakan dari HTML referensi ke nav Tabelbase.
 * Entri dari Kasir digabungkan dengan data contoh tanpa duplikasi nomor nota,
 * dan tampilan awal mengikuti bulan berjalan supaya transaksi baru terlihat.
 */
export function ArsipPenjualanPanel({
  arsipKasir = [],
}: ArsipPenjualanPanelProps = {}) {
  const [salesData] = useState<ArsipTransaksi[]>(() =>
    gabungArsip(
      arsipKasir.map((item) => ({ ...item })),
      arsipPenjualanContoh.map((item) => ({ ...item })),
    ),
  );
  const [state, setState] = useState<ArchiveState>({
    year: tahunHariIni,
    month: bulanHariIni - 1,
    selectedDate: null,
    category: "ALL",
    searchQuery: "",
  });
  const [clock, setClock] = useState(() => new Date());
  const [calendarHeight, setCalendarHeight] = useState(0);
  const handleCalendarHeightChange = useCallback((height: number) => {
    setCalendarHeight((current) => Math.abs(current - height) < 0.5 ? current : height);
  }, []);

  const monthPrefix = `${state.year}-${pad(state.month + 1)}`;
  const normalizedQuery = state.searchQuery.trim().toLocaleLowerCase("id-ID");
  const filteredSales = salesData.filter((item) => {
    if (state.selectedDate ? item.date !== state.selectedDate : !item.date.startsWith(monthPrefix)) return false;
    if (state.category !== "ALL" && item.category !== state.category) return false;
    if (normalizedQuery) {
      const matches = [item.id, item.motor, item.item, item.mechanic]
        .some((value) => value.toLocaleLowerCase("id-ID").includes(normalizedQuery));
      if (!matches) return false;
    }
    return true;
  });
  const totalRevenue = filteredSales.reduce((sum, item) => sum + item.total, 0);
  const monthlySales = Array.from({ length: 12 }, (_, index) =>
    salesData.filter((item) => {
      const [itemYear, itemMonth] = item.date.split("-").map(Number);
      return itemYear === state.year && itemMonth === index + 1;
    }),
  );
  const monthlyTotals = monthlySales.map((items) =>
    items.reduce((sum, item) => sum + item.total, 0),
  );
  const monthlyCounts = monthlySales.map((items) => items.length);
  const datesInMonth = [...new Set(
    salesData
      .filter((item) => item.date.startsWith(monthPrefix))
      .map((item) => item.date),
  )].sort().reverse();
  const activeTitle = state.selectedDate
    ? new Date(`${state.selectedDate}T00:00:00`).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : `${MONTHS_FULL[state.month]} ${state.year}`;
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const updateState = (patch: Partial<ArchiveState>) => {
    setState((old) => ({ ...old, ...patch }));
  };

  const selectDate = (date: string | null) => updateState({ selectedDate: date });
  const selectMonth = (index: number) => updateState({ month: index, selectedDate: null });

  const changeMonth = (offset: number) => {
    const next = new Date(state.year, state.month + offset, 1);
    updateState({ year: next.getFullYear(), month: next.getMonth(), selectedDate: null });
  };

  const resetFilters = () => updateState({ selectedDate: null, category: "ALL", searchQuery: "" });

  return (
    <main className={styles.page} aria-label="Tabelbase arsip penjualan">
      <ArsipTopBar clock={clock} />

      <div className={styles.workspace}>
        <ArsipSidebar
          state={state}
          salesData={salesData}
          datesInMonth={datesInMonth}
          onSearchChange={(value) => updateState({ searchQuery: value })}
          onSelectDate={selectDate}
          onChangeMonth={changeMonth}
          onResetFilters={resetFilters}
          onCalendarHeightChange={handleCalendarHeightChange}
        />

        <section className={styles.mainContent} aria-label="Konten arsip penjualan">
          <ArsipSalesTable
            sales={filteredSales}
            activeTitle={activeTitle}
            totalRevenue={totalRevenue}
          />
          <ArsipChart
            monthlyTotals={monthlyTotals}
            monthlyCounts={monthlyCounts}
            calendarHeight={calendarHeight}
            year={state.year}
            month={state.month}
            onSelectMonth={selectMonth}
          />
        </section>
      </div>
    </main>
  );
}
