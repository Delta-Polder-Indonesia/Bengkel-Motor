import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArsipPenjualanPanel,
  KasirPanel,
  NotifikasiPanel,
  PembukuanPanel,
  Sidebar,
  InfoPanel,
  LoginPanel,
  TabelbasePanel,
  WorkshopPanel,
  type NavItemId,
} from "./components";
import {
  arsipDariNota,
  bacaSimpananMekanik,
  bacaSimpananPembukuan,
  bacaSimpananServis,
  bacaSimpananSistem,
  bacaSimpananStok,
  bacaSimpananTransaksi,
  buatNota,
  gabungArsip,
  gabungKasMasuk,
  hapusSimpananMekanik,
  hapusSimpananPembukuan,
  hapusSimpananServis,
  hapusSimpananSistem,
  hapusSimpananStok,
  hapusSimpananTransaksi,
  kasMasukDariNota,
  KOLOM_BERANDA_AWAL,
  absensiTampilanPembukuan,
  catatAbsensi,
  mekanikAwal,
  motorDiToko,
  namaMekanikHadir,
  partMasterContoh,
  PENGATURAN_AWAL,
  partOrderContoh,
  petakanStockKeBeranda,
  selesaikanAntrian,
  tambahNota,
  tandaiDikirim,
  tanggalHariIni,
  buatKlienSesi,
  MODE_DATA_AKTIF,
  muatSnapshotServer,
  penulisan,
  pesanGalat,
  type HasilPenulisan,
  type PenggunaApi,
  type AbsensiShift,
  type AntrianServis,
  type ShiftKerja,
  type StatusKehadiran,
  type ArsipTransaksi,
  type BarangBeranda,
  type BerandaColumn,
  type DraftSelStok,
  type KolomAreaKerjaSimpanan,
  cekStok,
  itemKasirDariBeranda,
  kirimanDariAntrian,
  kurangiStok,
  petaStokBeranda,
  type DataBayarKasir,
  type HasilTambahKasir,
  type KasMasuk,
  type KirimanServisKasir,
  type MekanikBengkel,
  type ItemKasir,
  type NotaKasir,
  type PengaturanSistem,
  type Part,
  type PartOrder,
} from "./data";
import styles from "./App.module.css";

const NAV_STORAGE_KEY = "navTerbuka";

function bacaPreferensiNav(): boolean {
  try {
    return window.localStorage.getItem(NAV_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export default function App() {
  // Mode data ditentukan saat build. `lokal` (bawaan) memakai localStorage
  // seperti Tahap 1-8; `server` memakai API dan menutup penulisan lokal.
  const modeServer = MODE_DATA_AKTIF === "server";
  const klienSesi = useMemo(() => buatKlienSesi(), []);
  const [sesi, setSesi] = useState<PenggunaApi | null | undefined>(
    modeServer ? undefined : null,
  );
  const [galatData, setGalatData] = useState("");
  const [navTerbuka, setNavTerbuka] = useState(bacaPreferensiNav);
  const [panelAktif, setPanelAktif] = useState<NavItemId>("home");
  const [kataKunci, setKataKunci] = useState("");
  // Simpanan demo (memori browser) dibaca sekali saat aplikasi dimuat.
  const [simpananAwal] = useState(() => bacaSimpananStok());
  const [stockBarang, setStockBarang] = useState<Part[]>(() =>
    simpananAwal ? [...simpananAwal.parts] : [...partMasterContoh],
  );
  const [partsOrderList, setPartsOrderList] = useState<PartOrder[]>(() =>
    simpananAwal ? [...simpananAwal.orders] : [...partOrderContoh],
  );
  const [skemaAreaKerja, setSkemaAreaKerja] = useState<KolomAreaKerjaSimpanan[]>(
    () => simpananAwal?.skemaAreaKerja ?? [],
  );
  // Baris tagihan kasir dimiliki App: klik nama barang di Beranda langsung
  // menambahkannya, walau halaman Kasir sedang tidak dibuka.
  const [keranjangKasir, setKeranjangKasir] = useState<ItemKasir[]>([]);
  // Riwayat nota lunas dibaca sekali saat aplikasi dimuat dari kunci
  // terpisah, bengkel.transaksi.v1, supaya tidak menimpa simpanan stok.
  const [daftarNota, setDaftarNota] = useState<NotaKasir[]>(
    () => bacaSimpananTransaksi()?.nota ?? [],
  );
  // Catatan Pembukuan (kas masuk) dan Arsip penjualan hasil Kasir dibaca
  // dari kunci tersendiri, bengkel.pembukuan.v1.
  const [kasMasukKasir, setKasMasukKasir] = useState<KasMasuk[]>(
    () => bacaSimpananPembukuan()?.kasMasuk ?? [],
  );
  const [arsipKasir, setArsipKasir] = useState<ArsipTransaksi[]>(
    () => bacaSimpananPembukuan()?.arsip ?? [],
  );
  // Modul Mekanik: daftar mekanik dan absensi shift dibaca dari kunci
  // tersendiri, bengkel.mekanik.v1. Daftar ini juga sumber dropdown Nama
  // Mekanik di footer Kasir, sehingga tidak ada dua daftar yang berbeda.
  const [simpananMekanikAwal] = useState(() => bacaSimpananMekanik());
  const [mekanikList, setMekanikList] = useState<MekanikBengkel[]>(
    () => simpananMekanikAwal?.mekanik ?? mekanikAwal(),
  );
  const [absensiShift, setAbsensiShift] = useState<AbsensiShift[]>(
    () => simpananMekanikAwal?.absensi ?? [],
  );
  // Modul Servis: antrian servis disimpan pada kunci bengkel.servis.v1.
  // Kiriman ke Kasir hanya membawa nama mekanik dan biaya jasa, bukan stok.
  const [simpananServisAwal] = useState(() => bacaSimpananServis());
  const [antrianServis, setAntrianServis] = useState<AntrianServis[]>(
    () => simpananServisAwal?.antrian ?? [],
  );
  // Data demo Pembukuan hanya tampilan (tidak menulis simpanan); reset data
  // demo mematikannya sampai aplikasi dimuat ulang.
  const [demoPembukuanAktif, setDemoPembukuanAktif] = useState(true);
  // Permintaan membuka tab tertentu di Tabelbase dari panel lain (Notifikasi).
  const [permintaanTab, setPermintaanTab] = useState<{
    tab: "servis";
    token: number;
  } | null>(null);
  const tokenPermintaanTab = useRef(0);
  const [kirimanServis, setKirimanServis] =
    useState<KirimanServisKasir | null>(null);
  const tokenKirimanServis = useRef(0);
  // Profil bengkel dan ukuran kertas nota disimpan di bengkel.sistem.v1.
  const [simpananSistemAwal] = useState(() => bacaSimpananSistem());
  const [pengaturanSistem, setPengaturanSistem] = useState<PengaturanSistem>(
    () => simpananSistemAwal?.pengaturan ?? PENGATURAN_AWAL,
  );
  // Draft edit sel area kerja disimpan di App agar tidak hilang saat pindah menu.
  const [draftSel, setDraftSel] = useState<Record<string, DraftSelStok>>({});
  // Keadaan terakhir yang benar-benar diterbitkan, dipakai tombol Batal.
  const [partsTerbit, setPartsTerbit] = useState<Part[]>(() =>
    simpananAwal ? [...simpananAwal.partsTerbit] : [...partMasterContoh],
  );
  const [skemaTerbit, setSkemaTerbit] = useState<KolomAreaKerjaSimpanan[]>(
    () => simpananAwal?.skemaTerbit ?? [],
  );
  // Beranda adalah hasil tabel Stock Barang: nilai awalnya sudah dipetakan
  // dari master stok yang sama, bukan katalog terpisah. Bila ada simpanan,
  // Beranda memakai tampilan terakhir yang benar-benar diterbitkan.
  const [dataBeranda, setDataBeranda] = useState<BarangBeranda[]>(() => {
    const tersimpan = simpananAwal?.beranda;
    if (tersimpan && tersimpan.barang.length > 0) return tersimpan.barang;
    return petakanStockKeBeranda(
      simpananAwal?.parts ?? partMasterContoh,
      KOLOM_BERANDA_AWAL,
    );
  });
  const [berandaColumns, setBerandaColumns] = useState<BerandaColumn[]>(() => {
    const tersimpan = simpananAwal?.beranda;
    return tersimpan && tersimpan.columns.length > 0
      ? tersimpan.columns
      : KOLOM_BERANDA_AWAL;
  });
  // Stok aktif yang dilihat kasir = stok pada tabel Beranda.
  const stokBeranda = useMemo(() => petaStokBeranda(dataBeranda), [dataBeranda]);

  // Klik nama barang pada tabel Beranda menambahkan barang ke tagihan kasir.
  // Validasi stok dilakukan di sini karena App pemilik data stok.
  const tambahKeKasir = useCallback(
    (barang: BarangBeranda): HasilTambahKasir => {
      const sudahDiKeranjang =
        keranjangKasir.find((item) => item.kode === barang.kode)?.qty ?? 0;
      const cek = cekStok({
        nama: barang.nama,
        qtyDiminta: sudahDiKeranjang + 1,
        stokTersedia: stokBeranda[barang.kode],
      });
      if (!cek.boleh) {
        return {
          berhasil: false,
          pesan: cek.pesan ?? `Stok ${barang.nama} tidak mencukupi.`,
        };
      }
      setKeranjangKasir((lama) => {
        const posisi = lama.findIndex((item) => item.kode === barang.kode);
        if (posisi >= 0) {
          return lama.map((item, indeks) =>
            indeks === posisi ? { ...item, qty: item.qty + 1 } : item,
          );
        }
        return [...lama, itemKasirDariBeranda(barang)];
      });
      return {
        berhasil: true,
        pesan: `${barang.nama} masuk ke tabel Kasir.`,
      };
    },
    [keranjangKasir, stokBeranda],
  );

  /**
   * Potong stok setelah BAYAR berhasil. Ini satu-satunya tempat stok kasir
   * berkurang: master tabel atas, tampilan Beranda, dan simpanan browser
   * diperbarui bersamaan supaya reload tidak memotong dua kali.
   */
  /** Satu tempat melaporkan kegagalan penyimpanan ke layar. */
  const catatHasil = useCallback((hasil: HasilPenulisan) => {
    if (!hasil.ok) setGalatData(hasil.pesan);
  }, []);

  /** Memuat keenam domain dari API setelah sesi diketahui (mode server). */
  const terapkanSnapshot = useCallback(async () => {
    const snapshot = await muatSnapshotServer();
    if (snapshot.pesan) {
      setGalatData(snapshot.pesan);
      return;
    }
    if (snapshot.parts) {
      setStockBarang(snapshot.parts.parts);
      setDataBeranda(snapshot.parts.beranda.barang);
      setBerandaColumns(snapshot.parts.beranda.columns);
      setPartsTerbit(snapshot.parts.partsTerbit);
    }
    if (snapshot.transaksi) setDaftarNota(snapshot.transaksi);
    if (snapshot.pembukuan) {
      setKasMasukKasir(snapshot.pembukuan.kasMasuk);
      setArsipKasir(snapshot.pembukuan.arsip);
    }
    if (snapshot.mekanik) {
      setMekanikList(snapshot.mekanik.mekanik);
      setAbsensiShift(snapshot.mekanik.absensi);
    }
    if (snapshot.servis) setAntrianServis(snapshot.servis);
    if (snapshot.sistem) setPengaturanSistem(snapshot.sistem);
  }, []);

  /** Pemeriksaan sesi sekali saat aplikasi dibuka pada mode server. */
  useEffect(() => {
    if (!modeServer) return;
    let aktif = true;
    void klienSesi
      .sesiSekarang()
      .then((pengguna) => {
        if (!aktif) return;
        setSesi(pengguna);
        if (pengguna) void terapkanSnapshot();
      })
      .catch((galat: unknown) => {
        if (!aktif) return;
        setSesi(null);
        setGalatData(pesanGalat(galat));
      });
    return () => {
      aktif = false;
    };
  }, [klienSesi, modeServer, terapkanSnapshot]);

  const tanganiMasuk = useCallback(
    async (username: string, sandi: string) => {
      try {
        const pengguna = await klienSesi.masuk(username, sandi);
        setSesi(pengguna);
        setGalatData("");
        void terapkanSnapshot();
        return null;
      } catch (galat) {
        return pesanGalat(galat);
      }
    },
    [klienSesi, terapkanSnapshot],
  );

  const tanganiKeluar = useCallback(() => {
    void klienSesi.keluar().finally(() => setSesi(null));
  }, [klienSesi]);

  const potongStokKasir = useCallback(
    (keranjang: ItemKasir[]) => {
      if (keranjang.length === 0) return;
      const partsBaru = kurangiStok(stockBarang, keranjang);
      const barangBaru = petakanStockKeBeranda(partsBaru, berandaColumns);
      setStockBarang(partsBaru);
      setDataBeranda(barangBaru);
      // Keadaan terbit ikut turun agar tombol Batal di Tabelbase tidak
      // menghidupkan kembali stok yang sudah terjual.
      setPartsTerbit(partsBaru.map((part) => ({ ...part })));
      void penulisan
        .simpanStok({
          parts: partsBaru,
          orders: partsOrderList,
          skemaAreaKerja,
          partsTerbit: partsBaru,
          skemaTerbit,
          beranda: { columns: berandaColumns, barang: barangBaru },
        })
        .then(catatHasil);
    },
    [
      berandaColumns,
      partsOrderList,
      skemaAreaKerja,
      skemaTerbit,
      stockBarang,
    ],
  );

  /**
   * Tutup transaksi kasir: potong stok sekali, lalu catat nota bernomor
   * pada riwayat. Catatan dan potongan stok hanya dibuat di sini, sehingga
   * cetak ulang dari riwayat tidak pernah mengubah keduanya.
   */
  const selesaikanPembayaran = useCallback(
    async (data: DataBayarKasir): Promise<NotaKasir | null> => {
      if (MODE_DATA_AKTIF === "server") {
        // Server yang menentukan nomor nota, harga, dan potongan stok. Kunci
        // idempoten dibuat sekali per percobaan bayar.
        const mekanikId =
          mekanikList.find((mekanik) => mekanik.nama === data.mekanik)?.id ??
          null;
        const kunci = `bayar-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 10)}`;
        const { hasil, pesan } = await penulisan.buatNota({
          items: data.keranjang.map((item) => ({
            part_code: item.kode,
            qty: item.qty,
          })),
          mekanikId,
          jasaServis: data.jasaServis,
          tunai: data.tunai,
          kunciIdempoten: kunci,
        });
        if (!hasil) {
          setGalatData(pesan);
          return null;
        }
        setDaftarNota((lama) => tambahNota(lama, hasil.nota));
        const partsBaru = stockBarang.map((part) =>
          hasil.stok[part.code] === undefined
            ? part
            : { ...part, stock: hasil.stok[part.code] },
        );
        setStockBarang(partsBaru);
        setDataBeranda(petakanStockKeBeranda(partsBaru, berandaColumns));
        setPartsTerbit(partsBaru.map((part) => ({ ...part })));
        setKasMasukKasir(hasil.pembukuan.kasMasuk);
        setArsipKasir(hasil.pembukuan.arsip);
        return hasil.nota;
      }

      potongStokKasir(data.keranjang);
      const nota = buatNota({ ...data, daftar: daftarNota });
      const daftarBaru = tambahNota(daftarNota, nota);
      setDaftarNota(daftarBaru);
      void penulisan.simpanTransaksi(daftarBaru).then(catatHasil);
      // Pembukuan dan Arsip penjualan mengikuti nota yang sama. Penggabungan
      // memakai nomor nota sebagai kunci, jadi memanggil ini lagi untuk nota
      // yang sudah tercatat tidak menambah baris.
      const kasBaru = gabungKasMasuk(kasMasukKasir, kasMasukDariNota(nota));
      const arsipBaru = gabungArsip(arsipKasir, [arsipDariNota(nota)]);
      setKasMasukKasir(kasBaru);
      setArsipKasir(arsipBaru);
      void penulisan
        .simpanPembukuan({ kasMasuk: kasBaru, arsip: arsipBaru })
        .then(catatHasil);
      return nota;
    },
    [
      arsipKasir,
      berandaColumns,
      catatHasil,
      daftarNota,
      kasMasukKasir,
      mekanikList,
      potongStokKasir,
      stockBarang,
    ],
  );

  /**
   * Dropdown Nama Mekanik di Kasir hanya berisi mekanik aktif yang sudah
   * absen hari ini. Sumbernya absensi yang sama dengan halaman Pembukuan.
   */
  const hariIni = tanggalHariIni();
  /**
   * Absensi tampilan: absensi nyata ditambah absensi demo selama data demo
   * Pembukuan aktif. Tidak pernah ditulis ke simpanan; absensi nyata selalu
   * menang atas entri demo untuk mekanik yang sama.
   */
  const absensiTampilan = useMemo(
    () =>
      demoPembukuanAktif
        ? absensiTampilanPembukuan(absensiShift, hariIni)
        : absensiShift,
    [absensiShift, demoPembukuanAktif, hariIni],
  );
  const mekanikHadirKasir = useMemo(
    () => namaMekanikHadir(absensiTampilan, mekanikList, hariIni),
    [absensiTampilan, hariIni, mekanikList],
  );

  /** Simpan daftar mekanik dan absensi; ditulis ke memori browser langsung. */
  const simpanDataMekanik = useCallback(
    (mekanik: MekanikBengkel[], absensi: AbsensiShift[]) => {
      setMekanikList(mekanik);
      setAbsensiShift(absensi);
      void penulisan.simpanMekanik({ mekanik, absensi }).then(catatHasil);
    },
    [],
  );

  /**
   * Catat absensi dari halaman Pembukuan ke simpanan mekanik yang sama
   * dengan tab Mekanik, supaya filter Kasir ikut berubah tanpa dua daftar.
   */
  const catatAbsensiMekanik = useCallback(
    (mekanikId: string, shift: ShiftKerja, status: StatusKehadiran) => {
      simpanDataMekanik(
        mekanikList,
        catatAbsensi(absensiShift, {
          tanggal: tanggalHariIni(),
          mekanikId,
          shift,
          status,
        }),
      );
    },
    [absensiShift, mekanikList, simpanDataMekanik],
  );

  /** Simpan antrian servis; ditulis ke memori browser langsung. */
  const simpanDataServis = useCallback((antrian: AntrianServis[]) => {
    setAntrianServis(antrian);
    void penulisan.simpanServis(antrian).then(catatHasil);
  }, []);

  /**
   * Kirim antrian Selesai ke Kasir. Hanya mengisi mekanik dan biaya jasa di
   * footer Kasir; stok, nota, dan kas masuk belum berubah sampai BAYAR.
   */
  const kirimServisKeKasir = useCallback((antrian: AntrianServis) => {
    tokenKirimanServis.current += 1;
    setAntrianServis((lama) => {
      const baru = tandaiDikirim(
        lama,
        antrian.id,
        new Date().toISOString(),
      );
      void penulisan.simpanServis(baru).then(catatHasil);
      return baru;
    });
    setKirimanServis(kirimanDariAntrian(antrian, tokenKirimanServis.current));
    setPanelAktif("kasir");
  }, []);

  /**
   * Nyatakan satu motor menginap selesai dan keluar toko. Jasanya menjadi hak
   * mekanik; tidak ada stok maupun nota yang ditulis di sini.
   */
  const selesaikanMotorServis = useCallback((antrian: AntrianServis) => {
    setAntrianServis((lama) => {
      const baru = selesaikanAntrian(lama, antrian.id, new Date().toISOString());
      void penulisan.simpanServis(baru).then(catatHasil);
      return baru;
    });
  }, []);

  /** Buka tab Servis dari panel Notifikasi. */
  const bukaTabServis = useCallback(() => {
    tokenPermintaanTab.current += 1;
    setPermintaanTab({ tab: "servis", token: tokenPermintaanTab.current });
    setPanelAktif("create");
  }, []);

  /** Simpan profil bengkel dan ukuran kertas nota. */
  const simpanPengaturanSistem = useCallback(
    (pengaturan: PengaturanSistem) => {
      setPengaturanSistem(pengaturan);
      void penulisan.simpanSistem(pengaturan).then(catatHasil);
    },
    [],
  );

  /**
   * Reset seluruh data demo: semua kunci memori browser dihapus dan state
   * dikembalikan ke data contoh. Dipanggil dari tab Sistem setelah konfirmasi.
   */
  const resetDataDemo = useCallback(() => {
    hapusSimpananStok();
    hapusSimpananTransaksi();
    hapusSimpananPembukuan();
    hapusSimpananMekanik();
    hapusSimpananServis();
    hapusSimpananSistem();
    setStockBarang([...partMasterContoh]);
    setPartsOrderList([...partOrderContoh]);
    setSkemaAreaKerja([]);
    setPartsTerbit([...partMasterContoh]);
    setSkemaTerbit([]);
    setDraftSel({});
    setDataBeranda(petakanStockKeBeranda(partMasterContoh, KOLOM_BERANDA_AWAL));
    setBerandaColumns(KOLOM_BERANDA_AWAL);
    setKeranjangKasir([]);
    setDaftarNota([]);
    setKasMasukKasir([]);
    setArsipKasir([]);
    setMekanikList(mekanikAwal());
    setAbsensiShift([]);
    setDemoPembukuanAktif(false);
    setAntrianServis([]);
    setKirimanServis(null);
    setPengaturanSistem(PENGATURAN_AWAL);
  }, []);

  // Terapkan pada tab Stok Barang memanggil ini: terbitkan tabel atas ke Beranda.
  const terbitkanStock = useCallback((parts: Part[], columns: BerandaColumn[]) => {
    setDataBeranda(petakanStockKeBeranda(parts, columns));
    setBerandaColumns(columns);
    // Simpan keadaan terbit untuk tombol Batal.
    setPartsTerbit(parts.map((part) => ({ ...part })));
    setSkemaTerbit(skemaAreaKerja.map((kolom) => ({ ...kolom })));
  }, [skemaAreaKerja]);

  // Batal: buang perubahan yang belum diterbitkan dan sinkronkan tabel atas
  // dengan data yang sekarang tampil di Beranda.
  const batalKeBeranda = useCallback(() => {
    const parts = partsTerbit.map((part) => ({ ...part }));
    setStockBarang(parts);
    setPartsOrderList([]);
    setDraftSel({});
    setSkemaAreaKerja(skemaTerbit);
    // Simpanan browser diselaraskan dengan tampilan hasil reset supaya reload
    // tidak memunculkan kembali draft yang sudah dibatalkan.
    if (MODE_DATA_AKTIF === "server" || bacaSimpananStok()) {
      void penulisan
        .simpanStok({
          parts,
          orders: [],
          skemaAreaKerja: skemaTerbit,
          partsTerbit,
          skemaTerbit,
          beranda: { columns: berandaColumns, barang: dataBeranda },
        })
        .then(catatHasil);
    }
    return parts.length;
  }, [berandaColumns, dataBeranda, partsTerbit, skemaTerbit]);
  // Simpan pada tab Stok Barang memanggil ini: tulis keadaan modul ke memori
  // browser tanpa menerbitkan apa pun ke Beranda.
  const simpanStok = useCallback(
    (state: {
      parts: Part[];
      orders: PartOrder[];
      skemaAreaKerja: KolomAreaKerjaSimpanan[];
    }) => {
      void penulisan
        .simpanStok({
          parts: state.parts,
          orders: state.orders,
          skemaAreaKerja: state.skemaAreaKerja,
          partsTerbit,
          skemaTerbit,
          beranda: { columns: berandaColumns, barang: dataBeranda },
        })
        .then(catatHasil);
      setSkemaAreaKerja(state.skemaAreaKerja);
      return true;
    },
    [berandaColumns, dataBeranda, partsTerbit, skemaTerbit],
  );
  const berandaAktif = panelAktif === "home";
  const kasirAktif = panelAktif === "kasir";
  const pembukuanAktif = panelAktif === "explore";
  const tabelbaseAktif = panelAktif === "board";
  const tambahProdukAktif = panelAktif === "create";
  const notifikasiAktif = panelAktif === "updates";
  const pesanAktif = panelAktif === "messages";
  const pengaturanAktif = panelAktif === "settings";
  const daftarMotorDiToko = useMemo(
    () => motorDiToko(antrianServis),
    [antrianServis],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(NAV_STORAGE_KEY, String(navTerbuka));
    } catch {
      // Preferensi navigasi opsional; panel tetap berfungsi tanpa storage.
    }
  }, [navTerbuka]);

  if (modeServer && sesi === undefined) {
    return (
      <div className={styles.layarMemuat} role="status">
        Memuat data dari server...
      </div>
    );
  }

  if (modeServer && sesi === null) {
    return (
      <LoginPanel
        onMasuk={tanganiMasuk}
        keterangan="Mode data server aktif. Masuk memakai akun bengkel yang diberikan admin."
      />
    );
  }

  return (
    <>
      <Sidebar
        isExpanded={navTerbuka}
        jumlahKasir={keranjangKasir.length}
        jumlahNotifikasi={daftarMotorDiToko.length}
        onToggle={() => setNavTerbuka((terbuka) => !terbuka)}
        onNavigate={setPanelAktif}
      />
      <div className={styles.mainWrapper}>
        {(galatData || modeServer) && (
          <div
            className={galatData ? styles.bilahGalat : styles.bilahInfo}
            role={galatData ? "alert" : "status"}
          >
            <span className={styles.bilahTeks}>
              {galatData ||
                `Mode server aktif sebagai ${sesi?.nama ?? "-"} (${sesi?.peran ?? "-"})`}
            </span>
            {galatData ? (
              <button
                type="button"
                className={styles.bilahTombol}
                onClick={() => setGalatData("")}
              >
                Tutup
              </button>
            ) : null}
            {modeServer ? (
              <button
                type="button"
                className={styles.bilahTombol}
                onClick={tanganiKeluar}
              >
                Keluar
              </button>
            ) : null}
          </div>
        )}
        {kasirAktif ? (
          <KasirPanel
            keranjang={keranjangKasir}
            onKeranjangChange={setKeranjangKasir}
            kolomBeranda={berandaColumns}
            stokBeranda={stokBeranda}
            onBayarSukses={selesaikanPembayaran}
            notaTersimpan={daftarNota}
            kirimanServis={kirimanServis}
            pengaturan={pengaturanSistem}
            daftarMekanik={mekanikHadirKasir}
          />
        ) : tabelbaseAktif ? (
          <ArsipPenjualanPanel arsipKasir={arsipKasir} />
        ) : tambahProdukAktif ? (
          <TabelbasePanel
            partsMaster={stockBarang}
            onPartsMasterChange={setStockBarang}
            partsOrderList={partsOrderList}
            onPartsOrderListChange={setPartsOrderList}
            onStockPublished={terbitkanStock}
            onSimpanStok={simpanStok}
            skemaAreaKerja={skemaAreaKerja}
            onSkemaAreaKerjaChange={setSkemaAreaKerja}
            draftSel={draftSel}
            onDraftSelChange={setDraftSel}
            onBatalKeBeranda={batalKeBeranda}
            mekanikList={mekanikList}
            absensiShift={absensiShift}
            catatanNota={daftarNota}
            onSimpanMekanik={simpanDataMekanik}
            antrianServis={antrianServis}
            onSimpanServis={simpanDataServis}
            onKirimServisKeKasir={kirimServisKeKasir}
            pengaturanSistem={pengaturanSistem}
            onSimpanSistem={simpanPengaturanSistem}
            onResetData={resetDataDemo}
            permintaanTab={permintaanTab}
            onPermintaanTabDipakai={() => setPermintaanTab(null)}
          />
        ) : notifikasiAktif ? (
          <NotifikasiPanel
            motor={daftarMotorDiToko}
            onBukaServis={bukaTabServis}
            onSelesaikan={selesaikanMotorServis}
          />
        ) : pesanAktif ? (
          <InfoPanel
            judul="Belum Ada Pesan"
            keterangan="Menu Pesan belum termasuk cakupan tahap ini, jadi belum ada pesan masuk yang bisa dibaca di aplikasi. Catatan yang berhubungan dengan pelanggan tetap disimpan pada nota Kasir dan pada catatan motor menginap di tab Servis."
          />
        ) : pengaturanAktif ? (
          <InfoPanel
            judul="Pengaturan"
            keterangan="Pengaturan bengkel diatur di menu Tambah produk, tab Sistem: profil bengkel, ukuran kertas nota, dan reset data demo. Menu ini belum punya halaman sendiri."
          />
        ) : pembukuanAktif ? (
          <PembukuanPanel
            catatanNota={daftarNota}
            mekanikList={mekanikList}
            absensiShift={absensiTampilan}
            onCatatAbsensi={catatAbsensiMekanik}
            demoAktif={demoPembukuanAktif}
          />
        ) : berandaAktif ? (
          <WorkshopPanel
            kataKunci={kataKunci}
            onKataKunciChange={setKataKunci}
            barang={dataBeranda}
            columns={berandaColumns}
            onTambahKeKasir={tambahKeKasir}
            jumlahKasir={keranjangKasir.length}
          />
        ) : (
          <InfoPanel
            judul="Halaman Tidak Dikenal"
            keterangan="Menu ini belum punya halaman. Pilih Beranda, Kasir, Pembukuan, Tabelbase, Tambah produk, atau Notifikasi pada panel kiri."
          />
        )}
      </div>
    </>
  );
}
