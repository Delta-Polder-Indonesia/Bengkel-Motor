import { useEffect, useState } from "react";
import { dateString } from "./arsip.utils";
import styles from "./ArsipPagination.module.css";

type SlideDirection = "slideNext" | "slidePrev" | "";

interface PaginationChevronProps {
  direction: "left" | "right";
}

function PaginationChevron({ direction }: PaginationChevronProps) {
  return (
    <svg
      className={styles.chevronIcon}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <polyline
        points={direction === "left" ? "15 18 9 12 15 6" : "9 18 15 12 9 6"}
      />
    </svg>
  );
}

interface ArsipPaginationProps {
  /** Tanggal yang memiliki arsip; urutan tampilan diurutkan kronologis. */
  dates: string[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
}

const lastDayOfPreviousMonth = (date: string) => {
  const value = new Date(`${date}T00:00:00`);
  value.setMonth(value.getMonth(), 0);
  return dateString(value);
};

const firstDayOfNextMonth = (date: string) => {
  const value = new Date(`${date}T00:00:00`);
  value.setMonth(value.getMonth() + 1, 1);
  return dateString(value);
};

/** Pagination tanggal arsip dengan kotak aktif tetap di posisi tengah. */
export function ArsipPagination({
  dates,
  selectedDate,
  onSelectDate,
}: ArsipPaginationProps) {
  const [slideDirection, setSlideDirection] = useState<SlideDirection>("");
  const archiveDates = [...dates].sort();
  const selectedIndex = selectedDate ? archiveDates.indexOf(selectedDate) : -1;
  const focusDate = selectedDate || archiveDates[archiveDates.length - 1] || null;

  let previousArchiveDate: string | undefined;
  let nextArchiveDate: string | undefined;
  if (selectedIndex >= 0) {
    previousArchiveDate = archiveDates[selectedIndex - 1];
    nextArchiveDate = archiveDates[selectedIndex + 1];
  } else if (selectedDate) {
    const earlierDates = archiveDates.filter((date) => date < selectedDate);
    previousArchiveDate = earlierDates[earlierDates.length - 1];
    nextArchiveDate = archiveDates.find((date) => date > selectedDate);
  } else {
    // Saat seluruh bulan ditampilkan, tengah menunjukkan arsip terbaru.
    previousArchiveDate = archiveDates[archiveDates.length - 2];
  }

  useEffect(() => {
    if (!slideDirection) return;
    const timer = window.setTimeout(() => setSlideDirection(""), 180);
    return () => window.clearTimeout(timer);
  }, [selectedDate, slideDirection]);

  const goToDate = (targetDate: string | null | undefined) => {
    if (!targetDate || !archiveDates.includes(targetDate) || targetDate === selectedDate) return;
    setSlideDirection(targetDate > (focusDate ?? targetDate) ? "slideNext" : "slidePrev");
    onSelectDate(targetDate);
  };

  // Tiga slot tidak pernah berpindah posisi. Pada batas tanpa arsip,
  // batas bulan tetap ditampilkan tetapi disabled (misalnya 29 [30] 1).
  const previousSlotDate = previousArchiveDate ?? (focusDate ? lastDayOfPreviousMonth(focusDate) : null);
  const nextSlotDate = nextArchiveDate ?? (focusDate ? firstDayOfNextMonth(focusDate) : null);
  const slots = [
    { date: previousSlotDate },
    { date: focusDate },
    { date: nextSlotDate },
  ];
  const canGoPrevious = selectedDate !== null && Boolean(previousArchiveDate);
  const canGoNext = selectedDate === null ? archiveDates.length > 0 : Boolean(nextArchiveDate);

  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <button
        type="button"
        className={`${styles.pageBtn} ${styles.navBtn}`}
        disabled={!canGoPrevious}
        aria-label="Previous"
        onClick={() => goToDate(previousArchiveDate)}
      >
        <PaginationChevron direction="left" />
        <span>Previous</span>
      </button>

      <div className={styles.numbersTrack} aria-label="Tanggal arsip">
        {slots.map(({ date }, slotIndex) => {
          const isEmpty = !date;
          const hasArchive = Boolean(date && archiveDates.includes(date));
          const isUnavailable = Boolean(date && !hasArchive);
          const isActive = Boolean(date && date === selectedDate);
          const dayNumber = date ? Number(date.slice(-2)) : 0;
          return (
            <button
              type="button"
              key={`slot-${slotIndex}`}
              className={`${styles.pageBtn} ${styles.numBtn} ${isActive ? styles.active : ""} ${isEmpty ? styles.emptySlot : ""} ${isUnavailable ? styles.unavailable : ""}`}
              disabled={isEmpty || isUnavailable}
              aria-hidden={isEmpty || undefined}
              aria-current={isActive ? "date" : undefined}
              tabIndex={isEmpty || isUnavailable ? -1 : undefined}
              title={date ?? undefined}
              onClick={() => goToDate(date)}
            >
              {isEmpty ? "0" : (
                <span
                  key={date}
                  className={slideDirection ? styles[slideDirection] : undefined}
                >
                  {dayNumber}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className={`${styles.pageBtn} ${styles.navBtn}`}
        disabled={!canGoNext}
        aria-label="Next"
        onClick={() => goToDate(selectedDate === null ? focusDate : nextArchiveDate)}
      >
        <span>Next</span>
        <PaginationChevron direction="right" />
      </button>
    </nav>
  );
}
