import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import {
  PAJAK_KASIR,
  TANPA_SERVIS,
  type BerandaColumn,
  type IdAksiKasir,
  type ItemKasir,
} from "../../../data";
import { KasirFooter } from "./KasirFooter";
import { KasirKalkulator } from "./KasirKalkulator";
import { KasirModal } from "./KasirModal";
import { KasirTagihan } from "./KasirTagihan";
import {
  ambilDigit,
  buatStruk,
  formatNominal,
  hitungSubtotal,
  hitungTotal,
  hitungTotalQty,
} from "./kasir.utils";
import styles from "./KasirPanel.module.css";

interface ModalQty {
  qty: string;
  diskon: string;
}

interface PratinjauStruk {
  judul: string;
  isi: string;
  jenis: "estimasi" | "lunas";
}

interface KasirPanelProps {
  /**
   * Baris tagihan milik App supaya nama barang yang diklik di Beranda bisa
   * langsung masuk ke tabel kasir walau panel kasir sedang tidak dibuka.
   */
  keranjang?: ItemKasir[];
  onKeranjangChange?: Dispatch<SetStateAction<ItemKasir[]>>;
  /** Skema kolom Beranda supaya judul kolom kasir selalu sama. */
  kolomBeranda?: BerandaColumn[];
  /** Nama mekanik dari master data (tanpa "Tanpa Servis"). */
  daftarMekanik?: string[];
  /** Tarif pajak aktif; sementara memakai PAJAK_KASIR sampai ada pengaturan. */
  pajak?: number;
}

/**
 * Halaman Kasir (POS): daftar barang yang dibeli di kiri, kalkulator
 * kembalian tunai di kanan, dan ringkasan pembayaran di footer.
 *
 * Barang masuk ke tagihan lewat klik nama barang di Beranda. Tahap ini
 * belum menyambung ke master Stok Barang, Pembukuan, maupun penyimpanan
 * transaksi; penyambungannya dikerjakan bertahap.
 */
export function KasirPanel({
  keranjang: keranjangApp = [],
  onKeranjangChange,
  kolomBeranda,
  daftarMekanik = [],
  pajak = PAJAK_KASIR,
}: KasirPanelProps = {}) {
  const keranjang = keranjangApp;
  const [indeksTerpilihState, setIndeksTerpilihState] = useState(0);
  const indeksTerpilih = Math.min(
    indeksTerpilihState,
    Math.max(0, keranjang.length - 1),
  );
  const setIndeksTerpilih = setIndeksTerpilihState;
  const setKeranjang = (next: ItemKasir[]) => onKeranjangChange?.(next);
  const [tunai, setTunai] = useState(0);
  const [mekanik, setMekanik] = useState<string>(TANPA_SERVIS);
  const [jasaServis, setJasaServis] = useState(0);
  const [modalQty, setModalQty] = useState<ModalQty | null>(null);
  const [struk, setStruk] = useState<PratinjauStruk | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  const pilihanMekanik = [TANPA_SERVIS, ...daftarMekanik];
  const subtotal = hitungSubtotal(keranjang, pajak);
  const total = hitungTotal(keranjang, jasaServis, pajak);
  const totalQty = hitungTotalQty(keranjang);

  const hapusItemTerpilih = () => {
    if (keranjang.length === 0) {
      setPesan(
        "Belum ada barang pada daftar tagihan. Klik nama barang di Beranda untuk menambahkannya.",
      );
      return;
    }
    const sisa = keranjang.filter((_, indeks) => indeks !== indeksTerpilih);
    setKeranjang(sisa);
    setIndeksTerpilih(Math.max(0, Math.min(indeksTerpilih, sisa.length - 1)));
  };

  const bukaModalQty = (indeks = indeksTerpilih) => {
    const item = keranjang[indeks];
    if (!item) {
      setPesan("Pilih salah satu baris tagihan terlebih dahulu.");
      return;
    }
    setIndeksTerpilih(indeks);
    setModalQty({ qty: String(item.qty), diskon: String(item.diskon) });
  };

  const terapkanQty = () => {
    if (!modalQty) return;
    const qtyBaru = Number.parseInt(modalQty.qty, 10);
    const diskonBaru = Number.parseFloat(modalQty.diskon.replace(",", "."));
    if (!Number.isFinite(qtyBaru) || qtyBaru <= 0) {
      setPesan("Jumlah qty harus lebih dari nol.");
      return;
    }
    const diskonAman = Number.isFinite(diskonBaru)
      ? Math.min(100, Math.max(0, diskonBaru))
      : 0;
    setKeranjang(
      keranjang.map((item, indeks) =>
        indeks === indeksTerpilih
          ? { ...item, qty: qtyBaru, diskon: diskonAman }
          : item,
      ),
    );
    setModalQty(null);
  };

  const resetTransaksi = () => {
    setKeranjang([]);
    setIndeksTerpilih(0);
    setTunai(0);
    setJasaServis(0);
    setMekanik(TANPA_SERVIS);
  };

  const ubahTunai = (teks: string) => setTunai(ambilDigit(teks));

  const tekanAngka = (nilai: string) => {
    const awal = tunai === 0 ? "" : String(tunai);
    const gabungan = `${awal}${nilai}`;
    if (gabungan.length > 12) return;
    setTunai(Number.parseInt(gabungan, 10) || 0);
  };

  const ubahMekanik = (nama: string) => {
    setMekanik(nama);
    if (nama === TANPA_SERVIS) setJasaServis(0);
  };

  const cetakNota = () => {
    if (keranjang.length === 0 && jasaServis <= 0) {
      setPesan("Tidak ada barang atau jasa servis untuk dicetak.");
      return;
    }
    setStruk({
      judul: "CETAK NOTA / ESTIMASI BIAYA",
      isi: buatStruk({
        keranjang,
        jasaServis,
        tunai,
        mekanik,
        status: "ESTIMASI / CETAK ULANG",
        pajak,
      }),
      jenis: "estimasi",
    });
  };

  const prosesBayar = () => {
    if (keranjang.length === 0 && jasaServis <= 0) {
      setPesan("Belum ada barang yang dibeli atau biaya jasa servis.");
      return;
    }
    if (tunai < total) {
      setPesan(
        `Uang tunai kurang Rp ${formatNominal(total - tunai)}. Silakan masukkan nominal uang pelanggan di kalkulator.`,
      );
      return;
    }
    setStruk({
      judul: "NOTA TRANSAKSI BENGKEL",
      isi: buatStruk({
        keranjang,
        jasaServis,
        tunai,
        mekanik,
        status: "LUNAS",
        pajak,
      }),
      jenis: "lunas",
    });
  };

  const jalankanAksi = (id: IdAksiKasir) => {
    switch (id) {
      case "cetak":
        cetakNota();
        return;
      case "laci":
        setPesan("Perintah buka laci kasir (Cash Drawer) telah dikirim.");
        return;
      case "uang-pas":
        setTunai(total);
        return;
      case "ubah-qty":
        bukaModalQty();
        return;
      case "hapus":
        hapusItemTerpilih();
        return;
      case "reset":
        resetTransaksi();
        return;
      default:
        return;
    }
  };

  useEffect(() => {
    const padaTombol = (event: KeyboardEvent) => {
      const adaModal = modalQty !== null || struk !== null || pesan !== null;
      if (event.key === "Escape") {
        if (adaModal) {
          event.preventDefault();
          setModalQty(null);
          setStruk(null);
          setPesan(null);
        }
        return;
      }
      if (adaModal) return;

      if (event.key === "F4") {
        event.preventDefault();
        bukaModalQty();
        return;
      }
      if (event.key === "F12") {
        event.preventDefault();
        prosesBayar();
        return;
      }
      if ((event.key === "d" || event.key === "D") && event.ctrlKey) {
        event.preventDefault();
        hapusItemTerpilih();
        return;
      }
      const tagAktif = document.activeElement?.tagName ?? "";
      if (tagAktif === "SELECT" || tagAktif === "INPUT") return;
      if (keranjang.length === 0) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setIndeksTerpilih((indeks) => (indeks + 1) % keranjang.length);
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setIndeksTerpilih(
          (indeks) => (indeks - 1 + keranjang.length) % keranjang.length,
        );
      }
    };

    window.addEventListener("keydown", padaTombol);
    return () => window.removeEventListener("keydown", padaTombol);
  });

  return (
    <div className={styles.halaman}>
      <div className={styles.areaKerja}>
        <KasirTagihan
          keranjang={keranjang}
          kolomBeranda={kolomBeranda}
          pajak={pajak}
          indeksTerpilih={indeksTerpilih}
          onPilihBaris={setIndeksTerpilih}
          onUbahQty={bukaModalQty}
        />
        <KasirKalkulator
          total={total}
          tunai={tunai}
          onUbahTunai={ubahTunai}
          onTekanAngka={tekanAngka}
          onKosongkanTunai={() => setTunai(0)}
          onAksi={jalankanAksi}
        />
      </div>

      <KasirFooter
        jumlahItem={keranjang.length}
        jumlahQty={totalQty}
        subtotal={subtotal}
        total={total}
        mekanik={mekanik}
        pilihanMekanik={pilihanMekanik}
        jasaServis={jasaServis}
        onUbahMekanik={ubahMekanik}
        onUbahJasaServis={(teks) => setJasaServis(ambilDigit(teks))}
        onBayar={prosesBayar}
      />

      {modalQty ? (
        <KasirModal
          judul="UBAH JUMLAH / QTY (F4)"
          lebar={330}
          onTutup={() => setModalQty(null)}
          aksi={
            <>
              <button
                type="button"
                className={styles.tombolModal}
                onClick={() => setModalQty(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className={`${styles.tombolModal} ${styles.tombolPrimer}`}
                onClick={terapkanQty}
              >
                Simpan
              </button>
            </>
          }
        >
          <div className={styles.labelQty}>
            {keranjang[indeksTerpilih]
              ? `${keranjang[indeksTerpilih].kode} - ${keranjang[indeksTerpilih].nama}`
              : "Baris tagihan"}
          </div>
          <label className={styles.barisIsian}>
            <span>Qty Baru:</span>
            <input
              type="number"
              min={1}
              className={styles.isianAngka}
              value={modalQty.qty}
              onChange={(event) =>
                setModalQty({ ...modalQty, qty: event.target.value })
              }
            />
          </label>
          <label className={styles.barisIsian}>
            <span>Diskon Item (%):</span>
            <input
              type="number"
              min={0}
              max={100}
              className={styles.isianAngka}
              value={modalQty.diskon}
              onChange={(event) =>
                setModalQty({ ...modalQty, diskon: event.target.value })
              }
            />
          </label>
        </KasirModal>
      ) : null}

      {struk ? (
        <KasirModal
          judul={struk.judul}
          onTutup={() => setStruk(null)}
          aksi={
            <>
              <button
                type="button"
                className={styles.tombolModal}
                onClick={() => window.print()}
              >
                Print Nota
              </button>
              {struk.jenis === "lunas" ? (
                <button
                  type="button"
                  className={`${styles.tombolModal} ${styles.tombolPrimer}`}
                  onClick={() => {
                    setStruk(null);
                    resetTransaksi();
                  }}
                >
                  Transaksi Baru
                </button>
              ) : (
                <button
                  type="button"
                  className={`${styles.tombolModal} ${styles.tombolPrimer}`}
                  onClick={() => setStruk(null)}
                >
                  Tutup
                </button>
              )}
            </>
          }
        >
          <pre className={styles.pratinjauNota}>{struk.isi}</pre>
        </KasirModal>
      ) : null}

      {pesan ? (
        <KasirModal
          judul="INFORMASI KASIR"
          lebar={330}
          onTutup={() => setPesan(null)}
          aksi={
            <button
              type="button"
              className={`${styles.tombolModal} ${styles.tombolPrimer}`}
              onClick={() => setPesan(null)}
            >
              OK
            </button>
          }
        >
          <p className={styles.teksPesan}>{pesan}</p>
        </KasirModal>
      ) : null}
    </div>
  );
}
