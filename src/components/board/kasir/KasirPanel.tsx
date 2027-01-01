import {
  useEffect,
  useState,
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  cekStok,
  lebarKertas,
  notaPadaTanggal,
  tanggalHariIni,
  TANPA_SERVIS,
  type BerandaColumn,
  type DataBayarKasir,
  type IdAksiKasir,
  type ItemKasir,
  type KirimanServisKasir,
  type NotaKasir,
  type PengaturanSistem,
} from "../../../data";
import { KasirFooter } from "./KasirFooter";
import { KasirKalkulator } from "./KasirKalkulator";
import { KasirModal } from "./KasirModal";
import { KasirRiwayatNota, type ModeBukaNota } from "./KasirRiwayatNota";
import { KasirTagihan } from "./KasirTagihan";
import {
  ambilDigit,
  buatStruk,
  formatNominal,
  hitungSubtotal,
  hitungTotal,
  hitungTotalQty,
  strukDariNota,
} from "./kasir.utils";
import styles from "./KasirPanel.module.css";

interface ModalQty {
  qty: string;
}

interface PratinjauStruk {
  judul: string;
  isi: string;
  /** Estimasi sebelum bayar, nota lunas, atau cetak ulang dari riwayat. */
  jenis: "estimasi" | "lunas" | "riwayat";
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
  /**
   * Nama mekanik yang boleh dipilih: hanya mekanik aktif yang sudah absen
   * (Hadir) pada tanggal hari ini, tanpa "Tanpa Servis".
   */
  daftarMekanik?: string[];
  /** Stok aktif Beranda per kode part; dipakai memvalidasi jumlah. */
  stokBeranda?: Record<string, number>;
  /**
   * Dipanggil tepat satu kali setelah BAYAR berhasil. App yang memotong
   * stok, memberi nomor nota, dan menyimpan catatannya ke memori browser.
   * Nilai baliknya dipakai untuk mencetak struk dari catatan resmi.
   */
  /**
   * Mode lokal mengembalikan nota langsung; mode server mengembalikan Promise
   * karena nomor nota dan potongan stok ditentukan server.
   */
  onBayarSukses?: (
    data: DataBayarKasir,
  ) => NotaKasir | null | Promise<NotaKasir | null>;
  /** Nota lunas tersimpan di browser, dibaca riwayat nota harian. */
  notaTersimpan?: NotaKasir[];
  /**
   * Kiriman dari tab Servis: hanya nama mekanik dan biaya jasa. Kasir tidak
   * memotong stok maupun mencatat nota sampai BAYAR ditekan.
   */
  kirimanServis?: KirimanServisKasir | null;
  /** Profil bengkel dan ukuran kertas nota dari tab Sistem. */
  pengaturan?: PengaturanSistem;
}

/**
 * Halaman Kasir (POS): daftar barang yang dibeli di kiri, kalkulator
 * kembalian tunai di kanan, dan ringkasan pembayaran di footer.
 *
 * Barang masuk ke tagihan lewat klik nama barang di Beranda. Saat BAYAR
 * berhasil, App memotong stok Beranda dan mencatat nota bernomor; riwayat
 * nota harian di panel kanan membaca catatan itu tanpa mengubah stok.
 * Penyambungan ke Pembukuan dan arsip penjualan dikerjakan pada tahap
 * berikutnya.
 */
export function KasirPanel({
  keranjang: keranjangApp = [],
  onKeranjangChange,
  kolomBeranda,
  daftarMekanik = [],
  stokBeranda = {},
  onBayarSukses,
  notaTersimpan = [],
  kirimanServis = null,
  pengaturan,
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
  const [riwayat, setRiwayat] = useState(false);
  // Kunci transaksi: setelah LUNAS, keranjang dikosongkan dan stok sudah
  // terpotong, sehingga BAYAR berikutnya tidak boleh memotong lagi.
  const [sudahBayar, setSudahBayar] = useState(false);
  // BAYAR mode server menunggu jawaban server; tombol dikunci selama proses.
  const [memprosesBayar, setMemprosesBayar] = useState(false);

  const pilihanMekanik = [TANPA_SERVIS, ...daftarMekanik];
  // Kiriman dari tab Servis mengisi mekanik dan jasa servis sekali per token.
  // Tidak ada barang, stok, atau nota yang disentuh di sini. Mekanik yang
  // belum absen hari ini tidak ada di dropdown, jadi kiriman seperti itu
  // hanya membawa biaya jasanya dan kasir diminta memilih mekanik hadir.
  useEffect(() => {
    if (!kirimanServis) return;
    const hadir = daftarMekanik.includes(kirimanServis.mekanik);
    setMekanik(hadir ? kirimanServis.mekanik : TANPA_SERVIS);
    setJasaServis(Math.max(0, Math.round(kirimanServis.jasaServis)));
    if (!hadir && kirimanServis.mekanik) {
      setPesan(
        `Mekanik ${kirimanServis.mekanik} tidak hadir hari ini.`,
      );
    }
  }, [kirimanServis?.token]);
  // Barang baru yang masuk keranjang berarti transaksi baru: buka kembali
  // kemungkinan bayar setelah nota LUNAS sebelumnya ditutup.
  useEffect(() => {
    if (keranjang.length > 0) setSudahBayar(false);
  }, [keranjang.length]);
  // Absensi hari ini bisa berubah (mis. mekanik dihapus dari absensi):
  // pilihan yang tidak lagi hadir dikembalikan ke "Tanpa Servis".
  useEffect(() => {
    setMekanik((lama) =>
      lama === TANPA_SERVIS || daftarMekanik.includes(lama)
        ? lama
        : TANPA_SERVIS,
    );
  }, [daftarMekanik]);
  const subtotal = hitungSubtotal(keranjang);
  const total = hitungTotal(keranjang, jasaServis);
  const totalQty = hitungTotalQty(keranjang);
  const jumlahNotaHariIni = notaPadaTanggal(notaTersimpan, tanggalHariIni()).length;

  /** Validasi stok untuk satu baris keranjang; null berarti lolos. */
  const pesanStokTidakCukup = (item: ItemKasir, qtyDiminta: number) => {
    const cek = cekStok({
      nama: item.nama,
      qtyDiminta,
      stokTersedia: stokBeranda[item.kode],
    });
    return cek.boleh ? null : (cek.pesan ?? `Stok ${item.nama} tidak mencukupi.`);
  };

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
    setModalQty({ qty: String(item.qty) });
  };

  const terapkanQty = () => {
    if (!modalQty) return;
    const qtyBaru = Number.parseInt(modalQty.qty, 10);
    if (!Number.isFinite(qtyBaru) || qtyBaru <= 0) {
      setPesan("Jumlah barang harus lebih dari nol.");
      return;
    }
    const item = keranjang[indeksTerpilih];
    if (!item) {
      setModalQty(null);
      return;
    }
    const tolakan = pesanStokTidakCukup(item, qtyBaru);
    if (tolakan) {
      // Tutup dialog jumlah supaya pesan penolakan tampil sendirian.
      setModalQty(null);
      setPesan(tolakan);
      return;
    }
    setKeranjang(
      keranjang.map((baris, indeks) =>
        indeks === indeksTerpilih ? { ...baris, qty: qtyBaru } : baris,
      ),
    );
    setModalQty(null);
  };

  const resetTransaksi = () => {
    // Hanya membersihkan keranjang dan kas. Stok Beranda tidak dikembalikan
    // karena pemotongan baru terjadi saat BAYAR berhasil.
    setKeranjang([]);
    setIndeksTerpilih(0);
    setTunai(0);
    setJasaServis(0);
    setMekanik(TANPA_SERVIS);
    setSudahBayar(false);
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
        profil: pengaturan?.profil,
      }),
      jenis: "estimasi",
    });
  };

  const prosesBayar = async () => {
    if (sudahBayar) {
      // Nota LUNAS masih terbuka: biarkan pengguna menutupnya dulu.
      if (!struk) {
        setPesan(
          "Transaksi ini sudah lunas dan stoknya sudah dipotong. Tekan Transaksi Baru untuk mulai lagi.",
        );
      }
      return;
    }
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
    // Validasi ulang seluruh baris: stok bisa berubah setelah barang masuk
    // ke keranjang.
    for (const item of keranjang) {
      const tolakan = pesanStokTidakCukup(item, item.qty);
      if (tolakan) {
        setPesan(tolakan);
        return;
      }
    }
    const cadangan = buatStruk({
      keranjang,
      jasaServis,
      tunai,
      mekanik,
      status: "LUNAS",
      profil: pengaturan?.profil,
    });
    // App memotong stok dan mencatat nota bernomor sekali di sini; struk
    // yang tampil dibangun ulang dari catatan resmi tersebut.
    setMemprosesBayar(true);
    let nota: NotaKasir | null = null;
    try {
      nota = (await onBayarSukses?.({ keranjang, mekanik, jasaServis, tunai })) ?? null;
    } finally {
      setMemprosesBayar(false);
    }
    if (!nota) {
      // Server menolak (mis. stok berubah): keranjang dibiarkan utuh supaya
      // kasir bisa memperbaiki, dan pesan galat tampil dari App.
      return;
    }
    setKeranjang([]);
    setIndeksTerpilih(0);
    setSudahBayar(true);
    setStruk({
      judul: `NOTA LUNAS ${nota.nomor}`,
      isi: strukDariNota(nota, pengaturan?.profil),
      jenis: "lunas",
    });
    void cadangan;
  };

  const bukaRiwayat = () => setRiwayat(true);

  /**
   * Buka satu nota dari riwayat. Hanya menampilkan struk dari catatan
   * tersimpan: tidak memotong stok dan tidak menambah nota baru.
   */
  const bukaNotaTersimpan = (nota: NotaKasir, mode: ModeBukaNota) => {
    setRiwayat(false);
    setStruk({
      judul:
        mode === "cetak"
          ? `CETAK ULANG NOTA ${nota.nomor}`
          : `NOTA ${nota.nomor}`,
      isi: strukDariNota(nota, pengaturan?.profil),
      jenis: "riwayat",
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
      const adaModal =
        modalQty !== null || struk !== null || pesan !== null || riwayat;
      if (event.key === "Escape") {
        if (adaModal) {
          event.preventDefault();
          setModalQty(null);
          setStruk(null);
          setPesan(null);
          setRiwayat(false);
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
          onBukaRiwayat={bukaRiwayat}
          jumlahNotaHariIni={jumlahNotaHariIni}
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
        memproses={memprosesBayar}
      />

      {modalQty ? (
        <KasirModal
          judul="UBAH JUMLAH BARANG (F4)"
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
            <span>Jumlah Baru:</span>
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
        </KasirModal>
      ) : null}

      {riwayat ? (
        <KasirModal
          judul="RIWAYAT NOTA HARIAN"
          lebar={660}
          onTutup={() => setRiwayat(false)}
          aksi={
            <button
              type="button"
              className={`${styles.tombolModal} ${styles.tombolPrimer}`}
              onClick={() => setRiwayat(false)}
            >
              Tutup
            </button>
          }
        >
          <KasirRiwayatNota
            nota={notaTersimpan}
            onBukaNota={bukaNotaTersimpan}
          />
        </KasirModal>
      ) : null}

      {struk ? (
        <KasirModal
          judul={struk.judul}
          onTutup={() => {
            const lunas = struk.jenis === "lunas";
            const kembaliKeRiwayat = struk.jenis === "riwayat";
            setStruk(null);
            // Menutup nota LUNAS mengakhiri transaksi, sama seperti tombol
            // Transaksi Baru, supaya kas dan jasa servis tidak tertinggal.
            // Nota hasil cetak ulang hanya kembali ke daftar riwayat.
            if (lunas) resetTransaksi();
            if (kembaliKeRiwayat) setRiwayat(true);
          }}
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
              ) : struk.jenis === "riwayat" ? (
                <button
                  type="button"
                  className={`${styles.tombolModal} ${styles.tombolPrimer}`}
                  onClick={() => {
                    setStruk(null);
                    setRiwayat(true);
                  }}
                >
                  Kembali ke Riwayat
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
          <div
            className={styles.lembarCetak}
            style={
              {
                "--lebar-nota": lebarKertas(pengaturan?.ukuranKertas ?? "80mm"),
              } as CSSProperties
            }
          >
            <pre className={styles.pratinjauNota}>{struk.isi}</pre>
          </div>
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
