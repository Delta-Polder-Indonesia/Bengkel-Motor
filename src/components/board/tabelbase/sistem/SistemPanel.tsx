import { useEffect, useState } from "react";
import {
  barisKepalaNota,
  KUNCI_SIMPANAN_MEKANIK,
  KUNCI_SIMPANAN_PEMBUKUAN,
  KUNCI_SIMPANAN_SERVIS,
  KUNCI_SIMPANAN_SISTEM,
  KUNCI_SIMPANAN_STOK,
  KUNCI_SIMPANAN_TRANSAKSI,
  labelUkuranKertas,
  UKURAN_KERTAS,
  type PengaturanSistem,
  type ProfilBengkel,
  type TabelbaseMenuConfig,
  type TabelbaseTabId,
  type UkuranKertas,
} from "../../../../data";
import { MAIN_TABS } from "../tabelbase.tabs";
import shell from "../TabelbaseWorkspace.module.css";
import styles from "./SistemPanel.module.css";

interface SistemPanelProps {
  /** Profil bengkel dan ukuran kertas dari App (bengkel.sistem.v1). */
  pengaturan: PengaturanSistem;
  onSimpan: (pengaturan: PengaturanSistem) => void;
  /** Hapus seluruh data demo di memori browser dan kembalikan ke awal. */
  onResetData: () => void;
  activeSide: string;
  config: TabelbaseMenuConfig;
  onSelectMain: (id: TabelbaseTabId) => void;
  onSelectSide: (item: string) => void;
  onToast: (pesan: string) => void;
}

const DAFTAR_KUNCI = [
  { kunci: KUNCI_SIMPANAN_STOK, isi: "Stok barang dan tampilan Beranda" },
  { kunci: KUNCI_SIMPANAN_TRANSAKSI, isi: "Riwayat nota Kasir" },
  { kunci: KUNCI_SIMPANAN_PEMBUKUAN, isi: "Kas masuk dan Arsip penjualan" },
  { kunci: KUNCI_SIMPANAN_MEKANIK, isi: "Data mekanik dan absensi" },
  { kunci: KUNCI_SIMPANAN_SERVIS, isi: "Antrian servis" },
  { kunci: KUNCI_SIMPANAN_SISTEM, isi: "Profil bengkel dan ukuran kertas" },
];

/**
 * Tab Sistem: profil bengkel yang dipakai kepala nota Kasir, ukuran kertas
 * printer, dan reset data demo dengan konfirmasi. Tidak ada pengaturan pajak
 * karena bengkel ini bebas pajak.
 */
export function SistemPanel({
  pengaturan,
  onSimpan,
  onResetData,
  activeSide,
  config,
  onSelectMain,
  onSelectSide,
  onToast,
}: SistemPanelProps) {
  const [draf, setDraf] = useState<ProfilBengkel>(pengaturan.profil);
  const [ukuran, setUkuran] = useState<UkuranKertas>(pengaturan.ukuranKertas);
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);

  // Selaraskan draf bila pengaturan berubah dari luar (mis. setelah reset).
  useEffect(() => {
    setDraf(pengaturan.profil);
    setUkuran(pengaturan.ukuranKertas);
  }, [pengaturan]);

  const ubahDraf = (patch: Partial<ProfilBengkel>) =>
    setDraf((lama) => ({ ...lama, ...patch }));

  const simpanProfil = () => {
    const nama = draf.nama.trim();
    if (!nama) {
      onToast("Nama bengkel belum diisi.");
      return;
    }
    onSimpan({
      ...pengaturan,
      profil: {
        nama,
        alamat: draf.alamat.trim(),
        kontak: draf.kontak.trim(),
      },
    });
    onToast("Profil bengkel disimpan dan dipakai sebagai kepala nota Kasir.");
  };

  const simpanUkuran = (nilai: UkuranKertas) => {
    setUkuran(nilai);
    onSimpan({ ...pengaturan, ukuranKertas: nilai });
    onToast(`Ukuran kertas nota: ${labelUkuranKertas(nilai)}.`);
  };

  const kepalaNota = barisKepalaNota(draf);

  const isiProfil = () => (
    <>
      <div className={styles.form}>
        <div className={styles.formJudul}>Profil Bengkel</div>
        <div className={styles.formBaris}>
          <label className={`${styles.isian} ${styles.isianLebar}`}>
            <span>Nama Bengkel</span>
            <input
              className={styles.kolomInput}
              value={draf.nama}
              onChange={(event) => ubahDraf({ nama: event.target.value })}
              placeholder="Nama bengkel"
            />
          </label>
          <label className={`${styles.isian} ${styles.isianLebar}`}>
            <span>Alamat</span>
            <input
              className={styles.kolomInput}
              value={draf.alamat}
              onChange={(event) => ubahDraf({ alamat: event.target.value })}
              placeholder="Jalan, nomor, kota"
            />
          </label>
          <label className={styles.isian}>
            <span>Kontak</span>
            <input
              className={styles.kolomInput}
              value={draf.kontak}
              onChange={(event) => ubahDraf({ kontak: event.target.value })}
              placeholder="08xx-xxxx-xxxx"
            />
          </label>
        </div>
        <div className={styles.formAksi}>
          <button
            type="button"
            className={styles.tombolUtama}
            onClick={simpanProfil}
          >
            Simpan Profil
          </button>
        </div>
      </div>

      <div className={styles.pratinjau}>
        <div className={styles.pratinjauJudul}>Kepala Nota Kasir</div>
        <pre className={styles.pratinjauNota}>
          {`======================================\n${kepalaNota
            .map((baris) => `       ${baris}`)
            .join("\n")}\n======================================`}
        </pre>
        <p className={styles.catatan}>
          Nama, alamat, dan kontak di atas dipakai pada setiap nota Kasir,
          termasuk cetak ulang dari riwayat.
        </p>
      </div>
    </>
  );

  const isiPrinter = () => (
    <div className={styles.form}>
      <div className={styles.formJudul}>Ukuran Kertas Printer Nota</div>
      <div className={styles.pilihanKertas}>
        {UKURAN_KERTAS.map((nilai) => (
          <label key={nilai} className={styles.kartuKertas}>
            <input
              type="radio"
              name="ukuran-kertas"
              value={nilai}
              checked={ukuran === nilai}
              onChange={() => simpanUkuran(nilai)}
            />
            <span className={styles.kartuJudul}>{labelUkuranKertas(nilai)}</span>
          </label>
        ))}
      </div>
      <p className={styles.catatan}>
        Lebar kertas dipakai aturan cetak pratinjau nota Kasir lewat media
        print, sehingga hasil cetak mengikuti printer thermal 58 mm atau
        80 mm yang dipakai.
      </p>
    </div>
  );

  const isiBackup = () => (
    <>
      <div className={styles.form}>
        <div className={styles.formJudul}>Data Demo di Memori Browser</div>
        <table className={styles.tabelKunci}>
          <thead>
            <tr>
              <th scope="col">Kunci</th>
              <th scope="col">Isi</th>
            </tr>
          </thead>
          <tbody>
            {DAFTAR_KUNCI.map((baris) => (
              <tr key={baris.kunci}>
                <td className={styles.kode}>{baris.kunci}</td>
                <td>{baris.isi}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={`${styles.form} ${styles.zonBahaya}`}>
        <div className={styles.formJudul}>Reset Data Demo</div>
        <p className={styles.catatan}>
          Semua data di atas dihapus dan aplikasi kembali ke data contoh awal.
          Tindakan ini tidak bisa dibatalkan.
        </p>
        {konfirmasiReset ? (
          <div className={styles.konfirmasi}>
            <p className={styles.teksKonfirmasi}>
              Yakin menghapus seluruh data demo? Semua nota, antrian, dan
              pengaturan akan hilang.
            </p>
            <div className={styles.formAksi}>
              <button
                type="button"
                className={styles.tombolBahaya}
                onClick={() => {
                  onResetData();
                  setKonfirmasiReset(false);
                  onToast("Data demo dihapus dan aplikasi kembali ke awal.");
                }}
              >
                Ya, Hapus Semua Data
              </button>
              <button
                type="button"
                className={styles.tombol}
                onClick={() => setKonfirmasiReset(false)}
              >
                Batal
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.formAksi}>
            <button
              type="button"
              className={styles.tombol}
              onClick={() => setKonfirmasiReset(true)}
            >
              Reset Data Demo
            </button>
          </div>
        )}
      </div>
    </>
  );

  const isiBelumAda = (nama: string) => (
    <div className={styles.kosongBagian}>
      <div className={styles.kosongJudul}>{nama}</div>
      <p className={styles.catatan}>
        Bagian ini belum termasuk cakupan tahap ini karena menunggu backend
        dan autentikasi pengguna. Profil bengkel, printer nota, dan backup
        data sudah aktif di panel samping.
      </p>
    </div>
  );

  const isi = () => {
    if (activeSide === "PRINTER NOTA") return isiPrinter();
    if (activeSide === "BACKUP DATA") return isiBackup();
    if (activeSide === "AKSES USER") return isiBelumAda("AKSES USER");
    return isiProfil();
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
              className={`${shell.mainTab} ${tab.id === "sistem" ? shell.mainTabActive : ""}`}
              aria-pressed={tab.id === "sistem"}
              onClick={() => onSelectMain(tab.id)}
            >
              <Icon />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
      <div className={shell.workspace}>
        <aside className={shell.sidebar} aria-label="Menu Sistem">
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
        <section className={shell.contentArea} aria-label="Konten Sistem">
          <div className={shell.innerFrame}>
            <div className={styles.judulBagian}>{activeSide}</div>
            <div className={styles.isiSistem}>{isi()}</div>
          </div>
        </section>
      </div>
    </div>
  );
}
