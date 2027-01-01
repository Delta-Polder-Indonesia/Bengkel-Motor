import { useMemo, useState } from "react";
import {
  barisPenjualanBarang,
  bulanTersedia,
  formatRupiah,
  namaBerkasLaporan,
  namaBerkasPenjualanBarang,
  notaPadaHari,
  rekapBarangHarian,
  rekapBulanan,
  tanggalAwalLaporan,
  teksCsvLaporan,
  teksCsvPenjualanBarang,
  totalBarisLaporan,
  type NotaKasir,
  type TabelbaseMenuConfig,
  type TabelbaseTabId,
} from "../../../../data";
import { MAIN_TABS } from "../tabelbase.tabs";
import shell from "../TabelbaseWorkspace.module.css";
import styles from "./TransaksiPanel.module.css";

interface TransaksiPanelProps {
  /** Riwayat nota lunas dari Kasir (bengkel.transaksi.v1). */
  nota: NotaKasir[];
  activeSide: string;
  config: TabelbaseMenuConfig;
  onSelectMain: (id: TabelbaseTabId) => void;
  onSelectSide: (item: string) => void;
  onToast: (pesan: string) => void;
}

/**
 * Tab Transaksi: buku penjualan barang toko per hari (tanpa jasa) dan laporan
 * harian lengkap berisi barang beserta jasa. Semua bagian hanya membaca
 * riwayat nota Kasir, dengan ekspor CSV dan cetak laporan sederhana.
 */
export function TransaksiPanel({
  nota,
  activeSide,
  config,
  onSelectMain,
  onSelectSide,
  onToast,
}: TransaksiPanelProps) {
  const hariIni = tanggalAwalLaporan();
  const [tanggal, setTanggal] = useState(hariIni);
  const bulanAwal = useMemo(() => {
    const terbaru = bulanTersedia(nota)[0];
    if (terbaru) return `${terbaru.tahun}-${String(terbaru.bulan + 1).padStart(2, "0")}`;
    return hariIni.slice(0, 7);
  }, [nota, hariIni]);
  const [bulan, setBulan] = useState(bulanAwal);

  const notaHari = useMemo(() => notaPadaHari(nota, tanggal), [nota, tanggal]);
  // Buku penjualan barang milik toko: hanya nilai barang, tanpa jasa.
  const barisBarangHari = useMemo(
    () => barisPenjualanBarang(notaHari),
    [notaHari],
  );
  const rekapBarang = useMemo(
    () => rekapBarangHarian(nota, tanggal),
    [nota, tanggal],
  );
  const [tahun, nomorBulan] = bulan.split("-").map(Number);
  const barisBulan = useMemo(
    () =>
      Number.isFinite(tahun) && Number.isFinite(nomorBulan)
        ? rekapBulanan(nota, tahun, nomorBulan - 1)
        : [],
    [nota, tahun, nomorBulan],
  );
  const totalBulan = useMemo(() => totalBarisLaporan(barisBulan), [barisBulan]);

  const unduhCsv = () => {
    const isi = teksCsvLaporan(barisBulan);
    const nama = namaBerkasLaporan(tahun, nomorBulan - 1);
    try {
      const blob = new Blob([isi], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const tautan = document.createElement("a");
      tautan.href = url;
      tautan.download = nama;
      document.body.appendChild(tautan);
      tautan.click();
      tautan.remove();
      URL.revokeObjectURL(url);
      onToast(`CSV ${nama} dibuat dari ${barisBulan.length} hari transaksi.`);
    } catch {
      onToast("Ekspor CSV tidak didukung browser ini.");
    }
  };

  const unduhCsvBarang = () => {
    const isi = teksCsvPenjualanBarang(barisBarangHari);
    const nama = namaBerkasPenjualanBarang(tanggal);
    try {
      const blob = new Blob([isi], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const tautan = document.createElement("a");
      tautan.href = url;
      tautan.download = nama;
      document.body.appendChild(tautan);
      tautan.click();
      tautan.remove();
      URL.revokeObjectURL(url);
      onToast(`CSV ${nama} dibuat dari ${barisBarangHari.length} nota barang.`);
    } catch {
      onToast("Ekspor CSV tidak didukung browser ini.");
    }
  };

  const cetakLaporan = () => {
    if (barisBulan.length === 0) {
      onToast("Belum ada nota pada bulan ini untuk dicetak.");
      return;
    }
    window.print();
  };

  const isiNotaHarian = () => (
    <>
      <div className={styles.bilahAtas}>
        <label className={styles.isian}>
          <span>Tanggal</span>
          <input
            type="date"
            className={styles.kolomInput}
            value={tanggal}
            onChange={(event) => setTanggal(event.target.value)}
          />
        </label>
        <button
          type="button"
          className={styles.tombol}
          onClick={() => setTanggal(hariIni)}
        >
          Hari Ini
        </button>
        <button
          type="button"
          className={styles.tombol}
          onClick={unduhCsvBarang}
        >
          Unduh CSV Barang
        </button>
        <span className={styles.ringkasan}>
          {`${rekapBarang.jumlahNota} nota - total barang ${formatRupiah(
            rekapBarang.nilaiBarang,
          )}`}
        </span>
      </div>

      <div className={styles.bungkusTabel}>
        <table className={styles.tabel}>
          <thead>
            <tr>
              <th scope="col">No</th>
              <th scope="col">No. Nota</th>
              <th scope="col">Jam</th>
              <th scope="col">Jumlah Barang</th>
              <th scope="col">Nilai Barang</th>
            </tr>
          </thead>
          <tbody>
            {barisBarangHari.length === 0 ? (
              <tr>
                <td colSpan={5} className={styles.kosong}>
                  Belum ada penjualan barang pada tanggal ini.
                </td>
              </tr>
            ) : (
              barisBarangHari.map((baris, indeks) => (
                <tr key={baris.nomor}>
                  <td>{indeks + 1}</td>
                  <td className={styles.kode}>{baris.nomor}</td>
                  <td>{baris.jam}</td>
                  <td>{baris.jumlahQty}</td>
                  <td className={styles.nominal}>
                    {formatRupiah(baris.nilaiBarang)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className={styles.catatan}>
        Buku penjualan barang milik toko: hanya nilai barang, tanpa jasa.
        Nota jasa saja tidak tampil di sini dan bisa dilihat pada Laporan
        Harian. Halaman ini hanya membaca riwayat nota Kasir.
      </p>
    </>
  );

  const isiLaporan = () => (
    <>
      <div className={styles.bilahAtas}>
        <label className={styles.isian}>
          <span>Bulan Laporan</span>
          <input
            type="month"
            className={styles.kolomInput}
            value={bulan}
            onChange={(event) => setBulan(event.target.value)}
          />
        </label>
        <button type="button" className={styles.tombol} onClick={unduhCsv}>
          Unduh CSV
        </button>
        <button type="button" className={styles.tombolUtama} onClick={cetakLaporan}>
          Cetak Laporan
        </button>
        <span className={styles.ringkasan}>
          {`${totalBulan.jumlahNota} nota - barang ${formatRupiah(totalBulan.totalPart)} - jasa ${formatRupiah(totalBulan.totalJasa)} - total ${formatRupiah(totalBulan.total)}`}
        </span>
      </div>

      <div className={styles.bungkusTabel}>
        <table className={styles.tabel}>
          <thead>
            <tr>
              <th scope="col">No</th>
              <th scope="col">Tanggal</th>
              <th scope="col">Jumlah Nota</th>
              <th scope="col">Total Qty</th>
              <th scope="col">Penjualan Barang</th>
              <th scope="col">Jasa Servis</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {barisBulan.length === 0 ? (
              <tr>
                <td colSpan={7} className={styles.kosong}>
                  Belum ada nota pada bulan ini.
                </td>
              </tr>
            ) : (
              barisBulan.map((baris, indeks) => (
                <tr key={baris.tanggal}>
                  <td>{indeks + 1}</td>
                  <td className={styles.kode}>{baris.tanggal}</td>
                  <td>{baris.jumlahNota}</td>
                  <td>{baris.totalQty}</td>
                  <td>{formatRupiah(baris.totalPart)}</td>
                  <td>{formatRupiah(baris.totalJasa)}</td>
                  <td className={styles.nominal}>{formatRupiah(baris.total)}</td>
                </tr>
              ))
            )}
            {barisBulan.length > 0 ? (
              <tr className={styles.barisTotal}>
                <td colSpan={2}>TOTAL</td>
                <td>{totalBulan.jumlahNota}</td>
                <td>{totalBulan.totalQty}</td>
                <td>{formatRupiah(totalBulan.totalPart)}</td>
                <td>{formatRupiah(totalBulan.totalJasa)}</td>
                <td className={styles.nominal}>{formatRupiah(totalBulan.total)}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className={styles.catatan}>
        Rekap dihitung ulang dari nota LUNAS setiap kali halaman dibuka.
        Ekspor CSV memakai pemisah titik koma agar terbaca di Excel.
      </p>
    </>
  );

  const isiBelumAda = (nama: string) => (
    <div className={styles.kosongBagian}>
      <div className={styles.kosongJudul}>{nama}</div>
      <p className={styles.catatan}>
        Bagian ini belum termasuk cakupan tahap ini. Daftar nota dan rekap
        penjualan sudah aktif di bagian Kasir / Nota dan Laporan Harian.
      </p>
    </div>
  );

  const isi = () => {
    if (activeSide === "PENGELUARAN") return isiBelumAda("PENGELUARAN");
    if (activeSide === "PIUTANG") return isiBelumAda("PIUTANG");
    if (activeSide === "LAPORAN HARIAN") return isiLaporan();
    return isiNotaHarian();
  };

  return (
    <div className={shell.nvrWindow}>
      <nav className={shell.mainNav} aria-label="Navigasi Tabelbase">
        {MAIN_TABS.map((tab) => {
          const Icon = tab.Icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`${shell.mainTab} ${tab.id === "transaksi" ? shell.mainTabActive : ""}`}
              aria-pressed={tab.id === "transaksi"}
              onClick={() => onSelectMain(tab.id)}
            >
              <Icon />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
      <div className={shell.workspace}>
        <aside className={shell.sidebar} aria-label="Menu Transaksi">
          {config.sideItems.map((item) => (
            <button
              key={item}
              type="button"
              className={`${shell.sideItem} ${activeSide === item ? shell.sideItemActive : ""}`}
              aria-pressed={activeSide === item}
              onClick={() => onSelectSide(item)}
            >
              {item}
            </button>
          ))}
        </aside>
        <section className={shell.contentArea} aria-label="Konten Transaksi">
          <div className={shell.innerFrame}>
            <div className={styles.judulBagian}>{activeSide}</div>
            {isi()}
          </div>
        </section>
      </div>
    </div>
  );
}
