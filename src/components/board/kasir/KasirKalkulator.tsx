import type { ComponentType } from "react";
import {
  CashDrawerIcon,
  EditQtyIcon,
  ExactMoneyIcon,
  PrinterIcon,
  ReceiptHistoryIcon,
  ResetIcon,
  TrashIcon,
  type IconProps,
} from "../../icons";
import {
  aksiKasir,
  tombolKeypadKasir,
  type IdAksiKasir,
} from "../../../data";
import { formatNominal } from "./kasir.utils";
import styles from "./KasirKalkulator.module.css";

/** Satu ikon untuk tiap aksi cepat, dipetakan lewat id aksi. */
const IKON_AKSI: Record<IdAksiKasir, ComponentType<IconProps>> = {
  cetak: PrinterIcon,
  laci: CashDrawerIcon,
  "uang-pas": ExactMoneyIcon,
  "ubah-qty": EditQtyIcon,
  hapus: TrashIcon,
  reset: ResetIcon,
};

interface KasirKalkulatorProps {
  total: number;
  tunai: number;
  onUbahTunai: (teks: string) => void;
  onTekanAngka: (nilai: string) => void;
  onKosongkanTunai: () => void;
  onAksi: (id: IdAksiKasir) => void;
  /** Membuka jendela riwayat nota harian. */
  onBukaRiwayat: () => void;
  /** Banyak nota lunas pada hari ini, tampil sebagai lencana kecil. */
  jumlahNotaHariIni: number;
}

/**
 * Kalkulator kembalian tunai (kolom kanan): total tagihan, input tunai,
 * tombol riwayat nota harian, aksi cepat kasir, dan keypad angka.
 */
export function KasirKalkulator({
  total,
  tunai,
  onUbahTunai,
  onTekanAngka,
  onKosongkanTunai,
  onAksi,
  onBukaRiwayat,
  jumlahNotaHariIni,
}: KasirKalkulatorProps) {
  const selisih = tunai - total;
  const adaTransaksi = total > 0 || tunai > 0;
  const kurangBayar = selisih < 0 && adaTransaksi;

  return (
    <aside className={styles.sidebar} aria-label="Kalkulator kembalian tunai">
      <div className={styles.panel}>
        <div className={styles.judulPanel}>KALKULATOR KEMBALIAN TUNAI</div>
        <div className={styles.isiPanel}>
          <div className={styles.kotakTotal}>
            <div className={styles.barisTotal}>
              <span>TOTAL TAGIHAN:</span>
              <strong>{`Rp ${formatNominal(total)}`}</strong>
            </div>
            <div className={styles.bungkusInput}>
              <span>TUNAI Rp</span>
              <input
                type="text"
                inputMode="numeric"
                className={styles.inputTunai}
                aria-label="Uang tunai diterima"
                value={formatNominal(tunai)}
                onChange={(event) => onUbahTunai(event.target.value)}
              />
            </div>
          </div>

          <div className={styles.kotakKembalian}>
            <span className={styles.labelKembalian}>
              {kurangBayar ? "KURANG BAYAR:" : "KEMBALIAN:"}
            </span>
            <span
              className={
                kurangBayar
                  ? `${styles.nilaiKembalian} ${styles.kurang}`
                  : styles.nilaiKembalian
              }
            >
              {`Rp ${formatNominal(Math.abs(selisih))}`}
            </span>
          </div>

          <button
            type="button"
            className={styles.tombolRiwayat}
            onClick={onBukaRiwayat}
          >
            <ReceiptHistoryIcon />
            <span>RIWAYAT NOTA HARIAN</span>
            {jumlahNotaHariIni > 0 ? (
              <span className={styles.lencana}>{jumlahNotaHariIni}</span>
            ) : null}
          </button>

          <div className={styles.gridAksi}>
            {aksiKasir.map((aksi) => {
              const Ikon = IKON_AKSI[aksi.id];
              const kelasTombol = [
                styles.tombolAksi,
                aksi.jenis === "cetak" ? styles.tombolCetak : undefined,
                aksi.jenis === "bahaya" ? styles.tombolBahaya : undefined,
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <button
                  key={aksi.id}
                  type="button"
                  className={kelasTombol}
                  onClick={() => onAksi(aksi.id)}
                >
                  <Ikon />
                  <span>{aksi.label}</span>
                </button>
              );
            })}
          </div>

          <div className={styles.keypad}>
            {tombolKeypadKasir.map((tombol) => (
              <button
                key={tombol.id}
                type="button"
                className={
                  tombol.jenis === "hapus"
                    ? `${styles.tombolAngka} ${styles.tombolHapus}`
                    : styles.tombolAngka
                }
                onClick={() => {
                  if (tombol.jenis === "hapus") {
                    onKosongkanTunai();
                    return;
                  }
                  if (tombol.nilai) onTekanAngka(tombol.nilai);
                }}
              >
                {tombol.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
