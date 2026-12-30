import { useEffect, useState } from "react";
import { formatRupiah } from "../../../data";
import { MONTHS_FULL, MONTHS_SHORT } from "./arsip.utils";
import styles from "./ArsipChart.module.css";

type ChartMetric = "revenue" | "orders";

interface ArsipChartProps {
  monthlyTotals: number[];
  monthlyCounts: number[];
  calendarHeight: number;
  year: number;
  month: number;
  onSelectMonth: (index: number) => void;
}

interface TooltipState {
  index: number;
  left: number;
  top: number;
  placement: "above" | "below";
}

const formatNumberID = (value: number) =>
  value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const formatCompactRupiah = (value: number) => {
  if (value >= 1000000) {
    return `Rp ${(value / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  }
  if (value >= 1000) {
    return `Rp ${Math.round(value / 1000).toLocaleString("id-ID")} rb`;
  }
  return formatRupiah(value);
};

const formatMetricValue = (metric: ChartMetric, value: number) =>
  metric === "revenue" ? formatCompactRupiah(value) : formatNumberID(value);

/** Kartu bar chart untuk omzet dan jumlah nota bulanan arsip. */
export function ArsipChart({
  monthlyTotals,
  monthlyCounts,
  calendarHeight,
  year,
  month,
  onSelectMonth,
}: ArsipChartProps) {
  const [activeMetric, setActiveMetric] = useState<ChartMetric>("revenue");
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const values = activeMetric === "revenue" ? monthlyTotals : monthlyCounts;
  const maximumValue = Math.max(...values, 1);
  const totalRevenue = monthlyTotals.reduce((sum, value) => sum + value, 0);
  const totalOrders = monthlyCounts.reduce((sum, value) => sum + value, 0);
  const barCount = monthlyTotals.length;

  useEffect(() => {
    setTooltip(null);
  }, [year, month, activeMetric]);

  const showTooltip = (index: number, clientX: number, clientY: number) => {
    const tooltipWidth = 180;
    const preferredLeft = clientX + 14;
    const left = preferredLeft + tooltipWidth > window.innerWidth - 10
      ? clientX - tooltipWidth - 14
      : preferredLeft;
    const placement = clientY < 180 ? "below" : "above";
    setTooltip({
      index,
      left: Math.min(Math.max(left, 10), Math.max(10, window.innerWidth - tooltipWidth - 10)),
      top: placement === "below" ? clientY + 18 : clientY - 14,
      placement,
    });
  };

  const showTooltipFromElement = (index: number, element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    showTooltip(index, rect.left + rect.width / 2, rect.top);
  };

  const metricValue = (index: number) => values[index] ?? 0;
  const tooltipValue = tooltip
    ? activeMetric === "revenue"
      ? formatRupiah(metricValue(tooltip.index))
      : `${formatNumberID(metricValue(tooltip.index))} nota`
    : "";

  return (
    <>
      <section
        className={styles.chartCard}
        aria-label="Grafik penjualan per tahun"
        style={calendarHeight > 0 ? { height: calendarHeight, flexBasis: calendarHeight } : undefined}
      >
        <div className={styles.cardHeader}>
          <div className={styles.headerInfo}>
            <h2 className={styles.headerTitle}>Grafik Penjualan Arsip</h2>
            <p className={styles.headerSubtitle}>Omzet dan jumlah nota bulanan • {year}</p>
          </div>

          <div className={styles.metricTabs} role="tablist" aria-label="Metrik grafik">
            {([
              { id: "revenue" as const, label: "Omzet", value: totalRevenue },
              { id: "orders" as const, label: "Nota", value: totalOrders },
            ]).map((metric) => (
              <button
                type="button"
                key={metric.id}
                className={`${styles.metricTab} ${activeMetric === metric.id ? styles.metricTabActive : ""}`}
                role="tab"
                aria-selected={activeMetric === metric.id}
                aria-controls="arsip-chart-panel"
                onClick={() => setActiveMetric(metric.id)}
              >
                <span className={styles.metricLabel}>{metric.label}</span>
                <span className={styles.metricValue}>{formatMetricValue(metric.id, metric.value)}</span>
              </button>
            ))}
          </div>
        </div>

        <div
          className={styles.chartBody}
          id="arsip-chart-panel"
          role="tabpanel"
          aria-label={activeMetric === "revenue" ? "Omzet bulanan" : "Jumlah nota bulanan"}
        >
          <div className={styles.chartStage}>
            <div className={styles.gridLines} aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => <div className={styles.gridLine} key={index} />)}
            </div>

            <div className={styles.barsContainer}>
              {monthlyTotals.map((_, index) => {
                const value = metricValue(index);
                const heightPercent = value === 0 ? 2 : Math.max(4, (value / maximumValue) * 86);
                const active = index === month;
                const valueLabel = activeMetric === "revenue" ? formatRupiah(value) : `${value} nota`;
                return (
                  <button
                    type="button"
                    key={MONTHS_SHORT[index]}
                    className={`${styles.barWrapper} ${active ? styles.barWrapperActive : ""}`}
                    aria-label={`${MONTHS_FULL[index]} ${year}: ${valueLabel}`}
                    aria-pressed={active}
                    onClick={() => onSelectMonth(index)}
                    onPointerDown={(event) => showTooltip(index, event.clientX, event.clientY)}
                    onPointerMove={(event) => showTooltip(index, event.clientX, event.clientY)}
                    onPointerLeave={() => setTooltip(null)}
                    onFocus={(event) => showTooltipFromElement(index, event.currentTarget)}
                    onBlur={() => setTooltip(null)}
                  >
                    <span
                      className={styles.bar}
                      style={{ height: `${heightPercent}%` }}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <div className={styles.xAxis} aria-hidden="true">
              {MONTHS_SHORT.map((label, index) => (
                <span
                  key={label}
                  className={`${styles.xLabel} ${index === 0 ? styles.first : ""} ${index === barCount - 1 ? styles.last : ""}`}
                  style={{ left: `${((index + 0.5) / (barCount || 1)) * 100}%` }}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div
        className={`${styles.tooltip} ${tooltip ? styles.tooltipVisible : ""} ${tooltip?.placement === "above" ? styles.tooltipAbove : styles.tooltipBelow}`}
        style={tooltip ? { left: tooltip.left, top: tooltip.top } : undefined}
        role="tooltip"
        aria-hidden={!tooltip}
      >
        {tooltip ? (
          <>
            <div className={styles.tooltipDate}>{MONTHS_FULL[tooltip.index]} {year}</div>
            <div className={styles.tooltipRow}>
              <span className={styles.tooltipKey}>
                <span className={styles.tooltipDot} />
                {activeMetric === "revenue" ? "Omzet" : "Nota"}
              </span>
              <span className={styles.tooltipVal}>{tooltipValue}</span>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
