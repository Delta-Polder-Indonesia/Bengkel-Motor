import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  absensiMekanikAwal,
  filterPekerjaanMekanik,
  formatTanggal,
  formatTanggalPanjang,
  jadwalPembukuan,
  tanggalHariIni,
  type AbsensiMekanik,
} from "../../../data";
import { AbsensiModal } from "./AbsensiModal";
import { PembukuanHeader } from "./PembukuanHeader";
import { PembukuanSidebar } from "./PembukuanSidebar";
import { PembukuanTable } from "./PembukuanTable";
import styles from "./PembukuanPanel.module.css";

/** Panel jadwal, absensi, dan biaya pekerjaan mekanik. */
export function PembukuanPanel() {
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [namaMekanik, setNamaMekanik] = useState("");
  const [absensi, setAbsensi] = useState<AbsensiMekanik[]>(() => [
    ...absensiMekanikAwal,
  ]);
  const [namaTerpilih, setNamaTerpilih] = useState<string | null>(
    () => absensiMekanikAwal[0]?.namaMekanik ?? null,
  );
  const inputNamaRef = useRef<HTMLInputElement>(null);
  const hariIni = tanggalHariIni();
  const labelTanggal = formatTanggal(hariIni);
  const labelTanggalPanjang = formatTanggalPanjang(hariIni);
  const absensiHariIni = absensi.filter((item) => item.tanggal === hariIni);
  const adaAbsensiHariIni = absensiHariIni.length > 0;
  const pekerjaanTerpilih = filterPekerjaanMekanik(
    jadwalPembukuan,
    namaTerpilih,
  );

  useEffect(() => {
    if (modalTerbuka) inputNamaRef.current?.focus();
  }, [modalTerbuka]);

  const tutupModal = () => setModalTerbuka(false);
  const simpanAbsensi = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nama = namaMekanik.trim();
    if (!nama) return;

    const tanggal = tanggalHariIni();
    setAbsensi((lama) => [...lama, { namaMekanik: nama, tanggal }]);
    setNamaMekanik("");
    tutupModal();
  };

  return (
    <main className={styles.pembukuanPage} aria-label="Pembukuan mekanik">
      <PembukuanHeader labelTanggalPanjang={labelTanggalPanjang} />
      <div className={styles.pembukuanLayout}>
        <PembukuanSidebar
          absensiHariIni={absensiHariIni}
          adaAbsensiHariIni={adaAbsensiHariIni}
          namaTerpilih={namaTerpilih}
          labelTanggal={labelTanggal}
          onSelectMekanik={setNamaTerpilih}
          onOpenModal={() => setModalTerbuka(true)}
        />
        <PembukuanTable
          namaTerpilih={namaTerpilih}
          pekerjaanTerpilih={pekerjaanTerpilih}
        />
      </div>

      <AbsensiModal
        modalTerbuka={modalTerbuka}
        namaMekanik={namaMekanik}
        labelTanggalPanjang={labelTanggalPanjang}
        inputNamaRef={inputNamaRef}
        onNamaChange={setNamaMekanik}
        onClose={tutupModal}
        onSubmit={simpanAbsensi}
      />
    </main>
  );
}
