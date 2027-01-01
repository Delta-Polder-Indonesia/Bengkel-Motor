import { useEffect, useMemo, useState } from "react";
import {
  formatRupiah,
  KOLOM_BERANDA_AWAL,
  type BarangBeranda,
  type BerandaColumn,
  type HasilTambahKasir,
} from "../../data";
import { BerandaStockTable } from "./BerandaStockTable";
import styles from "./WorkshopPanel.module.css";

interface WorkshopPanelProps {
  kataKunci: string;
  onKataKunciChange: (value: string) => void;
  barang?: BarangBeranda[];
  columns?: BerandaColumn[];
  /** Klik nama barang menambahkan barang ke tabel kasir. */
  onTambahKeKasir?: (barang: BarangBeranda) => HasilTambahKasir | void;
  /** Jumlah barang yang sudah menunggu di tabel kasir. */
  jumlahKasir?: number;
}

/** Beranda: pencarian harga dan stok sparepart bengkel. */
export function WorkshopPanel({
  kataKunci,
  onKataKunciChange,
  barang = [],
  columns = KOLOM_BERANDA_AWAL,
  onTambahKeKasir,
  jumlahKasir = 0,
}: WorkshopPanelProps) {
  const [kategori, setKategori] = useState("");
  const [merk, setMerk] = useState("");
  const [motor, setMotor] = useState("");
  const [kodeTerpilih, setKodeTerpilih] = useState<string | null>(null);
  const [notifikasiKasir, setNotifikasiKasir] = useState<{
    teks: string;
    gagal: boolean;
  } | null>(null);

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
        || item.kode.toLocaleLowerCase("id-ID").includes(kataKunciNormal);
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

  /** Klik nama barang: pilih baris untuk pratinjau harga sekaligus kirim ke kasir. */
  const kirimKeKasir = (item: BarangBeranda) => {
    const hasil = onTambahKeKasir?.(item);
    if (hasil && !hasil.berhasil) {
      setNotifikasiKasir({ teks: hasil.pesan, gagal: true });
      return;
    }
    setNotifikasiKasir({
      teks: hasil?.pesan ?? `${item.nama} masuk ke tabel Kasir.`,
      gagal: false,
    });
  };

  useEffect(() => {
    if (!notifikasiKasir) return;
    const timer = window.setTimeout(() => setNotifikasiKasir(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notifikasiKasir]);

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
              placeholder="Ketik nama sparepart atau kode part..."
              value={kataKunci}
              onChange={(event) => onKataKunciChange(event.target.value)}
            />
          </div>
        </div>

        <div className={styles.fileTableBox}>
          <BerandaStockTable
            barang={barangTampilan}
            columns={columns}
            selectedCode={kodeTerpilih}
            onSelect={pilihBarang}
            onTambahKeKasir={kirimKeKasir}
          />
        </div>

        <div
          className={`${styles.footerBar} ${itemTerpilih ? "" : styles.footerBarEmpty}`}
        >
          <div className={styles.petunjukKasir}>
            {jumlahKasir > 0
              ? `${jumlahKasir} barang di tabel Kasir. Klik nama barang untuk menambah.`
              : "Klik nama barang untuk memasukkannya ke tabel Kasir."}
          </div>
          {notifikasiKasir ? (
            <div
              className={
                notifikasiKasir.gagal
                  ? `${styles.notifikasiKasir} ${styles.notifikasiKasirGagal}`
                  : styles.notifikasiKasir
              }
              role="status"
            >
              {notifikasiKasir.teks}
            </div>
          ) : null}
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
