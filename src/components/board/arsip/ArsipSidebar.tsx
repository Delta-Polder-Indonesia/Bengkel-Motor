import { useEffect, useRef } from "react";
import type { ArsipTransaksi } from "../../../data";
import { FolderIcon } from "../../icons";
import { ArchiveTree } from "./ArsipTree";
import { ArsipPagination } from "./ArsipPagination";
import { buildMonthTree } from "./arsipTree.utils";
import {
  MONTHS_FULL,
  MONTHS_SHORT,
  WEEKDAYS,
  pad,
  type ArchiveState,
} from "./arsip.utils";
import styles from "./ArsipSidebar.module.css";

interface ArsipSidebarProps {
  state: ArchiveState;
  salesData: ArsipTransaksi[];
  datesInMonth: string[];
  onSearchChange: (value: string) => void;
  onSelectDate: (date: string | null) => void;
  onChangeMonth: (offset: number) => void;
  onResetFilters: () => void;
  onCalendarHeightChange: (height: number) => void;
}

/** Sidebar arsip dengan folder bulan dan file tanggal yang dapat dibuka/ditutup. */
export function ArsipSidebar({
  state,
  salesData,
  datesInMonth,
  onSearchChange,
  onSelectDate,
  onChangeMonth,
  onResetFilters,
  onCalendarHeightChange,
}: ArsipSidebarProps) {
  const calendarRef = useRef<HTMLDivElement>(null);
  const firstCalendarDay = new Date(state.year, state.month, 1).getDay();
  const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
  const monthName = MONTHS_FULL[state.month];
  const monthTree = buildMonthTree({
    year: state.year,
    month: state.month,
    name: monthName,
    dates: datesInMonth,
    salesData,
  });

  useEffect(() => {
    const element = calendarRef.current;
    if (!element) return;
    const updateHeight = () => onCalendarHeightChange(element.getBoundingClientRect().height);
    updateHeight();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [onCalendarHeightChange, state.year, state.month]);

  return (
    <aside className={styles.sidebar} aria-label="Folder arsip">
      <div className={styles.panelHeader}>
        <span className={styles.panelTitle}>
          <FolderIcon className={styles.folderIcon} />
          <span>Folder Arsip</span>
        </span>
        <span className={styles.onlineLabel}>Online</span>
      </div>
      <div className={styles.searchBox}>
        <input
          type="text"
          value={state.searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Cari folder / no. polisi / item..."
          aria-label="Cari folder arsip"
        />
      </div>

      <div className={styles.folderTree}>
        <ArchiveTree
          nodes={[monthTree]}
          selectedId={state.selectedDate ?? monthTree.id}
          onSelectFolder={onResetFilters}
          onSelectFile={(node) => onSelectDate(node.date)}
        />
      </div>

      <div ref={calendarRef} className={styles.calendarSection} aria-label="Kalender arsip">
        <div className={styles.calendarControls}>
          <button type="button" className={styles.calButton} aria-label="Bulan sebelumnya" onClick={() => onChangeMonth(-1)}>&lt;</button>
          <span>{MONTHS_SHORT[state.month]} {state.year}</span>
          <button type="button" className={styles.calButton} aria-label="Bulan berikutnya" onClick={() => onChangeMonth(1)}>&gt;</button>
        </div>
        <div className={styles.calendarGrid} aria-label={`Kalender ${monthName} ${state.year}`}>
          {WEEKDAYS.map((day) => <span key={day} className={styles.calendarDayHeader}>{day}</span>)}
          {Array.from({ length: firstCalendarDay }, (_, index) => <span key={`empty-${index}`} className={styles.calendarDayEmpty} aria-hidden="true" />)}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const day = index + 1;
            const date = `${state.year}-${pad(state.month + 1)}-${pad(day)}`;
            const hasData = salesData.some((item) => item.date === date);
            const selected = state.selectedDate === date;
            return (
              <button
                type="button"
                key={date}
                className={`${styles.calendarDay} ${hasData ? styles.calendarDayHasData : ""} ${selected ? styles.calendarDaySelected : ""}`}
                aria-label={`Lihat arsip ${date}`}
                aria-pressed={selected}
                onClick={() => onSelectDate(date)}
              >
                {day}
              </button>
            );
          })}
        </div>
        <div className={styles.sidebarFooter}>
          <ArsipPagination
            dates={datesInMonth}
            selectedDate={state.selectedDate}
            onSelectDate={onSelectDate}
          />
        </div>
      </div>
    </aside>
  );
}
