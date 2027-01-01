import { CartIcon } from "../../icons";
import { TANPA_SERVIS } from "../../../data";
import { formatNominal } from "./kasir.utils";
import styles from "./KasirFooter.module.css";

interface KasirFooterProps {
  jumlahItem: number;
  jumlahQty: number;
  subtotal: number;
  total: number;
  mekanik: string;
  /**
   * Pilihan mekanik, sudah termasuk "Tanpa Servis". Isinya hanya mekanik
   * aktif yang sudah absen hari ini.
   */
  pilihanMekanik: string[];
  jasaServis: number;
  onUbahMekanik: (nama: string) => void;
  onUbahJasaServis: (teks: string) => void;
  onBayar: () => void;
  /** Mode server menunggu jawaban; tombol dikunci selama proses. */
  memproses?: boolean;
}

/**
 * Footer kasir: ringkasan item, pilihan mekanik dan jasa servis,
 * total tagihan, serta tombol Bayar.
 */
export function KasirFooter({
  jumlahItem,
  jumlahQty,
  subtotal,
  total,
  mekanik,
  pilihanMekanik,
  jasaServis,
  onUbahMekanik,
  onUbahJasaServis,
  onBayar,
  memproses = false,
}: KasirFooterProps) {
  const tanpaServis = mekanik === TANPA_SERVIS;

  return (
    <footer className={styles.footer}>
      <div className={styles.ringkasan}>
        <div className={styles.kolom}>
          <div className={styles.baris}>
            <span>TOTAL ITEM :</span>
            <span>{jumlahItem}</span>
          </div>
          <div className={styles.baris}>
            <span>TOTAL QTY :</span>
            <span>{jumlahQty}</span>
          </div>
        </div>

        <div className={styles.kolom}>
          <div className={styles.baris}>
            <span id="kasir-label-mekanik">NAMA MEKANIK</span>
            <select
              className={`${styles.kolomInput} ${styles.rataKiri}`}
              aria-labelledby="kasir-label-mekanik"
              value={mekanik}
              onChange={(event) => onUbahMekanik(event.target.value)}
            >
              {pilihanMekanik.map((nama) => (
                <option key={nama} value={nama}>
                  {nama}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.baris}>
            <span id="kasir-label-jasa">JASA SERVIS</span>
            <input
              type="text"
              inputMode="numeric"
              className={`${styles.kolomInput} ${styles.rataKanan}`}
              aria-labelledby="kasir-label-jasa"
              value={formatNominal(jasaServis)}
              disabled={tanpaServis}
              onChange={(event) => onUbahJasaServis(event.target.value)}
            />
          </div>
        </div>

        <div className={styles.kolom}>
          <div className={styles.baris}>
            <span>SUBTOTAL :</span>
            <span>{formatNominal(subtotal)}</span>
          </div>
          <div className={styles.baris}>
            <span className={styles.labelTotal}>TOTAL :</span>
            <span className={styles.nilaiTotal}>{formatNominal(total)}</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        className={styles.tombolBayar}
        onClick={() => void onBayar()}
        disabled={memproses}
      >
        <CartIcon />
        <span>{memproses ? "MEMPROSES..." : "BAYAR (F12)"}</span>
      </button>
    </footer>
  );
}
