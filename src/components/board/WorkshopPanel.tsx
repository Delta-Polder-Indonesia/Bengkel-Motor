import { useMemo, useState } from "react";
import {
  formatRupiah,
  masterBarang,
  type BarangBeranda,
  type BerandaColumn,
} from "../../data";
import { BerandaStockTable } from "./BerandaStockTable";
import styles from "./WorkshopPanel.module.css";

interface WorkshopPanelProps {
  kataKunci: string;
  onKataKunciChange: (value: string) => void;
  barang?: BarangBeranda[];
  columns?: BerandaColumn[];
}

/** Beranda: pencarian harga dan stok sparepart bengkel. */
export function WorkshopPanel({
  kataKunci,
  onKataKunciChange,
  barang = masterBarang,
  columns,
}: WorkshopPanelProps) {
  const [kategori, setKategori] = useState("");
  const [merk, setMerk] = useState("");
  const [motor, setMotor] = useState("");
  const [kodeTerpilih, setKodeTerpilih] = useState<string | null>(null);
  const dynamicColumns = columns?.length ? columns : null;

  const kategoriOptions = useMemo(
    () => Array.from(new Set(barang.map((item) => item.kategori).filter(Boolean))),
    [barang],
  );
  const kataKunciNormal = kataKunci.trim().toLocaleLowerCase("id-ID");
  const merkNormal = merk.trim().toLocaleLowerCase("id-ID");
  const motorNormal = motor.trim().toLocaleLowerCase("id-ID");

  const barangTampilan = useMemo(() => {
    const kategoriNormal = kategori.trim().toLocaleLowerCase("id-ID");
    return barang.filter((item) => {
      const cocokKategori = !kategoriNormal
        || item.kategori.toLocaleLowerCase("id-ID") === kategoriNormal;
      const cocokMerk = !merkNormal
        || item.merk.toLocaleLowerCase("id-ID").includes(merkNormal);
      const cocokMotor = !motorNormal
        || item.motor.toLocaleLowerCase("id-ID").includes(motorNormal);
      const cocokNamaAtauKode = !kataKunciNormal
        || item.nama.toLocaleLowerCase("id-ID").includes(kataKunciNormal)
        || item.kode.toLocaleLowerCase("id-ID").includes(kataKunciNormal)
        || item.merk.toLocaleLowerCase("id-ID").includes(kataKunciNormal)
        || item.motor.toLocaleLowerCase("id-ID").includes(kataKunciNormal)
        || item.kategori.toLocaleLowerCase("id-ID").includes(kataKunciNormal);
      return cocokKategori && cocokMerk && cocokMotor && cocokNamaAtauKode;
    });
  }, [barang, kategori, kataKunciNormal, merkNormal, motorNormal]);

  const itemTerpilih = barang.find((item) => item.kode === kodeTerpilih) ?? null;

  const resetFilter = () => {
    setKategori("");
    setMerk("");
    setMotor("");
    onKataKunciChange("");
    setKodeTerpilih(null);
  };

  const pilihBarang = (item: BarangBeranda) => setKodeTerpilih(item.kode);

  return (
    <main className={styles.panelLayout} aria-label="Pencarian harga dan stok bengkel motor">
      <div className={styles.uiContainer}>
        <div className={styles.topControls}>
          <div className={styles.controlRow}>
            <label className={styles.labelText} htmlFor="kategoriSelect">Kategori</label>
            <div className={styles.selectWrapper}>
              <select
                id="kategoriSelect"
                value={kategori}
                onChange={(event) => setKategori(event.target.value)}
              >
                <option value="">Semua Kategori</option>
                {kategoriOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <span className={styles.selectArrowCircle} aria-hidden="true" />
            </div>
            <button
              type="button"
              className={`${styles.pillBtn} ${styles.btnReset}`}
              onClick={resetFilter}
            >
              Reset / Refresh
            </button>
          </div>

          <div className={styles.controlRow}>
            <label className={styles.labelText} htmlFor="merkInput">Merk Barang</label>
            <input
              type="text"
              id="merkInput"
              className={styles.pillField}
              placeholder="AHM, Yamalube, TDR..."
              value={merk}
              onChange={(event) => setMerk(event.target.value)}
            />
            <label className={styles.labelTextMid} htmlFor="motorInput">Tipe Motor</label>
            <input
              type="text"
              id="motorInput"
              className={styles.pillField}
              placeholder="Beat, NMAX, Vario..."
              value={motor}
              onChange={(event) => setMotor(event.target.value)}
            />
          </div>

          <div className={styles.controlRow}>
            <label className={styles.labelText} htmlFor="namaInput">Nama Barang</label>
            <input
              type="text"
              id="namaInput"
              className={styles.pillAddress}
              placeholder="Ketik nama sparepart, kode part, merk, atau tipe motor..."
              value={kataKunci}
              onChange={(event) => onKataKunciChange(event.target.value)}
            />
          </div>
        </div>

        <div
          className={styles.fileTableBox}
          role={dynamicColumns ? undefined : "table"}
          aria-label={dynamicColumns ? undefined : "Daftar sparepart"}
        >
          {dynamicColumns ? (
            <BerandaStockTable
              barang={barangTampilan}
              columns={dynamicColumns}
              selectedCode={kodeTerpilih}
              onSelect={pilihBarang}
            />
          ) : (
            <>
          <div className={styles.tableHeader} role="row">
            <div role="columnheader">Kode Part</div>
            <div role="columnheader">Nama Sparepart</div>
            <div role="columnheader">Merk</div>
            <div role="columnheader">Tipe Motor</div>
            <div role="columnheader">Harga Jual</div>
            <div role="columnheader">Stok</div>
          </div>
          <div className={styles.tableBody} id="barangTableBody" role="rowgroup">
            {barangTampilan.length === 0 ? (
              <div className={styles.emptyState}>
                Sparepart tidak ditemukan. Coba kata kunci lain atau klik Reset.
              </div>
            ) : (
              barangTampilan.map((item) => {
                const selected = kodeTerpilih === item.kode;
                const stokClass = `${styles.stockCell} ${
                  item.stok <= 5 ? styles.stockLow : ""
                }`;
                return (
                  <div
                    key={item.kode}
                    className={`${styles.fileRow} ${selected ? styles.selected : ""}`}
                    role="row"
                    tabIndex={0}
                    aria-selected={selected}
                    onClick={() => pilihBarang(item)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        pilihBarang(item);
                      }
                    }}
                  >
                    <div role="cell"><span className={styles.kodeBadge}>{item.kode}</span></div>
                    <div role="cell" className={styles.itemName} title={item.nama}>{item.nama}</div>
                    <div role="cell">{item.merk}</div>
                    <div role="cell">{item.motor}</div>
                    <div role="cell" className={styles.priceCell}>{formatRupiah(item.harga)}</div>
                    <div role="cell" className={stokClass}>{item.stok}</div>
                  </div>
                );
              })
            )}
          </div>
            </>
          )}
        </div>

        <div
          className={`${styles.footerBar} ${itemTerpilih ? "" : styles.footerBarEmpty}`}
        >
          <div
            className={`${styles.highlightPriceBox} ${itemTerpilih ? "" : styles.previewHidden}`}
            aria-hidden={!itemTerpilih}
          >
            <span id="selectedItemName" className={styles.selectedItemName}>
              {itemTerpilih ? `${itemTerpilih.nama} (${itemTerpilih.merk}):` : "\u00a0"}
            </span>
            <span id="selectedItemPrice" className={styles.highlightPriceValue}>
              {itemTerpilih ? formatRupiah(itemTerpilih.harga) : "\u00a0"}
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
