import { useEffect, useMemo, useState } from "react";
import {
  barisDemoPembukuan,
  formatTanggal,
  formatTanggalPanjang,
  mekanikHadirHariIni,
  susunTabelServis,
  tanggalHariIni,
  type AbsensiShift,
  type MekanikBengkel,
  type NotaKasir,
  type ShiftKerja,
  type StatusKehadiran,
} from "../../../data";
import { AbsensiModal } from "./AbsensiModal";
import { PembukuanHeader } from "./PembukuanHeader";
import { PembukuanSidebar } from "./PembukuanSidebar";
import { PembukuanTable } from "./PembukuanTable";
import styles from "./PembukuanPanel.module.css";

interface PembukuanPanelProps {
  /** Nota lunas Kasir; sumber satu-satunya baris tabel servis mekanik. */
  catatanNota?: NotaKasir[];
  /** Master mekanik untuk kode MK-xx dan urutan tabel. */
  mekanikList?: MekanikBengkel[];
  /** Absensi harian yang sama dengan tab Mekanik dan filter Kasir. */
  absensiShift?: AbsensiShift[];
  /**
   * Menampilkan baris contoh untuk mekanik yang belum punya pekerjaan nyata
   * hari ini. Dimatikan oleh reset data demo; tidak menulis simpanan apa pun.
   */
  demoAktif?: boolean;
  /** Menyimpan absensi ke simpanan mekanik (bengkel.mekanik.v1). */
  onCatatAbsensi?: (
    mekanikId: string,
    shift: ShiftKerja,
    status: StatusKehadiran,
  ) => void;
}

/**
 * Panel Pembukuan: nama mekanik yang sudah absen hari ini menjadi navigasi di
 * panel kiri, dan panel kanan menampilkan tabel servis milik satu mekanik
 * terpilih saja (bukan gabungan beberapa mekanik) dengan baris Jumlah total
 * harian. Tidak ada tabel kedua di
 * bawahnya; kas masuk Kasir tetap dicatat di lapisan data dan API, tetapi
 * tidak lagi ditampilkan sebagai tabel terpisah di halaman ini.
 *
 * Tabel servis tidak pernah menggabungkan pekerjaan beberapa mekanik. Barisnya
 * diturunkan dari nota lunas Kasir, jadi BAYAR yang berhasil langsung muncul
 * di tabel mekanik terpilih tanpa menulis ulang apa pun.
 */
export function PembukuanPanel({
  catatanNota = [],
  mekanikList = [],
  absensiShift = [],
  demoAktif = true,
  onCatatAbsensi,
}: PembukuanPanelProps = {}) {
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [namaTerpilih, setNamaTerpilih] = useState<string | null>(null);
  const hariIni = tanggalHariIni();
  const labelTanggal = formatTanggal(hariIni);
  const labelTanggalPanjang = formatTanggalPanjang(hariIni);

  const daftarHadir = useMemo(
    () => mekanikHadirHariIni(absensiShift, mekanikList, hariIni),
    [absensiShift, mekanikList, hariIni],
  );
  const tabel = useMemo(
    () =>
      susunTabelServis(
        catatanNota,
        mekanikList,
        absensiShift,
        hariIni,
        demoAktif ? barisDemoPembukuan(hariIni) : [],
      ),
    [absensiShift, catatanNota, demoAktif, mekanikList, hariIni],
  );
  const pilihanAbsensi = useMemo(
    () =>
      mekanikList
        .filter((item) => item.status === "Aktif")
        .map((item) => ({ id: item.id, nama: item.nama })),
    [mekanikList],
  );

  // Nama pada panel kiri berlaku seperti tab: satu nama terpilih, dan panel
  // kanan sepenuhnya milik mekanik itu. Bila absensi berubah, pilihan yang
  // sudah tidak hadir dikembalikan ke mekanik hadir pertama.
  useEffect(() => {
    setNamaTerpilih((lama) => {
      const masihHadir = daftarHadir.some(
        (item) =>
          lama !== null &&
          item.nama.toLocaleLowerCase("id-ID") === lama.toLocaleLowerCase("id-ID"),
      );
      if (lama && masihHadir) return lama;
      return daftarHadir[0]?.nama ?? null;
    });
  }, [daftarHadir]);

  const tabelTerpilih = useMemo(() => {
    if (!namaTerpilih) return null;
    const kunci = namaTerpilih.toLocaleLowerCase("id-ID");
    return (
      tabel.find(
        (item) => item.namaMekanik.toLocaleLowerCase("id-ID") === kunci,
      ) ?? null
    );
  }, [namaTerpilih, tabel]);

  const pilihMekanik = (nama: string) => setNamaTerpilih(nama);

  const simpanAbsensi = (
    mekanikId: string,
    shift: ShiftKerja,
    status: StatusKehadiran,
  ) => {
    const nama = mekanikList.find((item) => item.id === mekanikId)?.nama ?? "";
    onCatatAbsensi?.(mekanikId, shift, status);
    if (status === "Hadir" && nama) setNamaTerpilih(nama);
    setModalTerbuka(false);
  };

  return (
    <main className={styles.pembukuanPage} aria-label="Pembukuan mekanik">
      <PembukuanHeader labelTanggalPanjang={labelTanggalPanjang} />
      <div className={styles.pembukuanLayout}>
        <PembukuanSidebar
          daftarHadir={daftarHadir}
          namaTerpilih={namaTerpilih}
          labelTanggal={labelTanggal}
          onSelectMekanik={pilihMekanik}
          onOpenModal={() => setModalTerbuka(true)}
        />
        <div className={styles.kolomUtama}>
          <PembukuanTable tabel={tabelTerpilih} />
        </div>
      </div>

      <AbsensiModal
        modalTerbuka={modalTerbuka}
        labelTanggalPanjang={labelTanggalPanjang}
        pilihanMekanik={pilihanAbsensi}
        onClose={() => setModalTerbuka(false)}
        onSubmit={simpanAbsensi}
      />
    </main>
  );
}
