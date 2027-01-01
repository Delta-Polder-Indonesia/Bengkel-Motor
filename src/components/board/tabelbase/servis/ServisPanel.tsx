import { useMemo, useState, type FormEvent } from "react";
import {
  formatTanggalServis,
  formatRupiah,
  idAntrianBerikutnya,
  jamDariIso,
  labelAksiStatus,
  motorDiToko,
  pilihanMekanikServis,
  POTONGAN_LAPAK_PERSEN,
  rekapJasaMenginap,
  selesaikanAntrian,
  STATUS_SERVIS,
  statusBerikutnya,
  tanggalHariIni,
  totalJasaMenginap,
  ubahStatusAntrian,
  type AntrianServis,
  type MekanikBengkel,
  type StatusServis,
  type TabelbaseMenuConfig,
  type TabelbaseTabId,
} from "../../../../data";
import { MAIN_TABS } from "../tabelbase.tabs";
import shell from "../TabelbaseWorkspace.module.css";
import styles from "./ServisPanel.module.css";

interface FormMotor {
  nopol: string;
  motor: string;
  keluhan: string;
  mekanik: string;
  estimasi: string;
}

const FORM_KOSONG: FormMotor = {
  nopol: "",
  motor: "",
  keluhan: "",
  mekanik: "",
  estimasi: "",
};

interface ServisPanelProps {
  /** Motor masuk dari App; disimpan di bengkel.servis.v1. */
  antrian: AntrianServis[];
  /** Daftar mekanik dari modul Mekanik; pilihan hanya yang berstatus Aktif. */
  mekanik: MekanikBengkel[];
  activeSide: string;
  config: TabelbaseMenuConfig;
  onSelectMain: (id: TabelbaseTabId) => void;
  onSelectSide: (item: string) => void;
  onSimpan: (antrian: AntrianServis[]) => void;
  /**
   * Cadangan integrasi lama Servis ke Kasir. Alur baru tidak lagi memakai
   * tombol Kirim ke Kasir karena jasa servis menginap bersifat personal,
   * tetapi jalur datanya dibiarkan utuh sampai pemilik punya hasil survei.
   */
  onKirimKeKasir?: (antrian: AntrianServis) => void;
  onToast: (pesan: string) => void;
}

/**
 * Tab Servis: catatan motor yang menginap di toko karena pekerjaan besar
 * (misalnya turun mesin). Pemilik mencatat motor masuk, mekanik yang memegang,
 * dan biaya jasanya; setelah motor dinyatakan selesai dan keluar toko, jasa
 * itu masuk rekap JASA MENGINAP sebagai hak mekanik.
 *
 * Panel ini tidak memotong stok dan tidak menulis nota. Sparepart tetap
 * dicatat di Kasir saat pelanggan membayar, karena nilai barang milik toko.
 */
export function ServisPanel({
  antrian,
  mekanik,
  activeSide,
  config,
  onSelectMain,
  onSelectSide,
  onSimpan,
  onToast,
}: ServisPanelProps) {
  const namaMekanik = useMemo(() => pilihanMekanikServis(mekanik), [mekanik]);
  const [form, setForm] = useState<FormMotor>(() => ({
    ...FORM_KOSONG,
    mekanik: namaMekanik[0] ?? "",
  }));
  const [idDiubah, setIdDiubah] = useState<string | null>(null);
  const [tanggalRekap, setTanggalRekap] = useState(() => tanggalHariIni());
  const diToko = useMemo(() => motorDiToko(antrian), [antrian]);
  const selesai = useMemo(
    () => antrian.filter((item) => item.status === "Selesai"),
    [antrian],
  );
  const rekap = useMemo(
    () => rekapJasaMenginap(antrian, mekanik, tanggalRekap),
    [antrian, mekanik, tanggalRekap],
  );
  const jasaSelesaiTotal = useMemo(
    () => totalJasaMenginap(rekapJasaMenginap(antrian, mekanik)),
    [antrian, mekanik],
  );

  const ubahForm = (patch: Partial<FormMotor>) =>
    setForm((lama) => ({ ...lama, ...patch }));

  const batalUbah = () => {
    setForm({ ...FORM_KOSONG, mekanik: namaMekanik[0] ?? "" });
    setIdDiubah(null);
  };

  const simpanMotor = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nopol = form.nopol.trim().toUpperCase();
    if (!nopol) {
      onToast("Nomor polisi belum diisi.");
      return;
    }
    const jasa = Number.parseInt(form.estimasi, 10);
    const nominal = Number.isFinite(jasa) && jasa > 0 ? jasa : 0;
    const mekanikDipilih = form.mekanik || namaMekanik[0] || "";
    if (idDiubah) {
      onSimpan(
        antrian.map((item) =>
          item.id === idDiubah
            ? {
                ...item,
                nopol,
                motor: form.motor.trim(),
                keluhan: form.keluhan.trim(),
                mekanik: mekanikDipilih,
                estimasi: nominal,
              }
            : item,
        ),
      );
      onToast(`Motor ${idDiubah} diperbarui.`);
    } else {
      const baru: AntrianServis = {
        id: idAntrianBerikutnya(antrian),
        nopol,
        motor: form.motor.trim(),
        keluhan: form.keluhan.trim(),
        mekanik: mekanikDipilih,
        estimasi: nominal,
        status: "Menunggu",
        dibuatPada: new Date().toISOString(),
      };
      onSimpan([...antrian, baru]);
      onToast(`Motor ${nopol} masuk dengan kode ${baru.id}.`);
    }
    batalUbah();
  };

  const ubahMotor = (item: AntrianServis) => {
    setForm({
      nopol: item.nopol,
      motor: item.motor,
      keluhan: item.keluhan,
      mekanik: item.mekanik,
      estimasi: String(item.estimasi),
    });
    setIdDiubah(item.id);
  };

  const majukanStatus = (item: AntrianServis) => {
    const statusBaru = statusBerikutnya(item.status);
    onSimpan(
      statusBaru === "Selesai"
        ? selesaikanAntrian(antrian, item.id, new Date().toISOString())
        : ubahStatusAntrian(antrian, item.id, statusBaru),
    );
    onToast(
      statusBaru === "Selesai"
        ? `Motor ${item.nopol} selesai dan keluar toko.`
        : `Motor ${item.nopol} mulai dikerjakan.`,
    );
  };

  const ubahStatusLangsung = (item: AntrianServis, status: StatusServis) => {
    onSimpan(
      status === "Selesai"
        ? selesaikanAntrian(antrian, item.id, new Date().toISOString())
        : ubahStatusAntrian(antrian, item.id, status),
    );
    onToast(`Status motor ${item.nopol}: ${status}.`);
  };

  const hapusMotor = (item: AntrianServis) => {
    onSimpan(antrian.filter((baris) => baris.id !== item.id));
    if (idDiubah === item.id) batalUbah();
    onToast(`Catatan motor ${item.nopol} dihapus.`);
  };

  const bilahRingkasan = () => (
    <div className={styles.bilahAtas}>
      <span className={styles.ringkasan}>
        {`Di toko: ${diToko.length} motor - Selesai: ${selesai.length} motor - Jasa masuk: ${formatRupiah(jasaSelesaiTotal)}`}
      </span>
    </div>
  );

  const tabelMotor = (daftar: AntrianServis[], kosong: string) => (
    <div className={styles.bungkusTabel}>
      <table className={styles.tabel}>
        <thead>
          <tr>
            <th scope="col">No</th>
            <th scope="col">Kode</th>
            <th scope="col">Masuk</th>
            <th scope="col">No. Polisi</th>
            <th scope="col">Tipe Motor</th>
            <th scope="col">Pekerjaan</th>
            <th scope="col">Mekanik</th>
            <th scope="col">Jasa</th>
            <th scope="col">Status</th>
            <th scope="col">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {daftar.length === 0 ? (
            <tr>
              <td colSpan={10} className={styles.kosong}>
                {kosong}
              </td>
            </tr>
          ) : (
            daftar.map((item, indeks) => (
              <tr key={item.id}>
                <td>{indeks + 1}</td>
                <td className={styles.kode}>{item.id}</td>
                <td>
                  {`${formatTanggalServis(item.dibuatPada)} ${jamDariIso(item.dibuatPada)}`}
                </td>
                <td>{item.nopol}</td>
                <td>{item.motor || "-"}</td>
                <td>{item.keluhan || "-"}</td>
                <td>{item.mekanik || "-"}</td>
                <td>{formatRupiah(item.estimasi)}</td>
                <td>
                  <select
                    className={styles.kolomInput}
                    aria-label={`Status motor ${item.nopol}`}
                    value={item.status}
                    onChange={(event) =>
                      ubahStatusLangsung(
                        item,
                        event.target.value as StatusServis,
                      )
                    }
                  >
                    {STATUS_SERVIS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </td>
                <td className={styles.selAksi}>
                  {item.status !== "Selesai" ? (
                    <button
                      type="button"
                      className={styles.tombolUtama}
                      aria-label={`${labelAksiStatus(item.status)} motor ${item.nopol}`}
                      onClick={() => majukanStatus(item)}
                    >
                      {labelAksiStatus(item.status)}
                    </button>
                  ) : (
                    <span className={styles.lencanaTerkirim}>
                      {`Keluar ${jamDariIso(item.selesaiPada ?? item.dibuatPada)}`}
                    </span>
                  )}
                  <button
                    type="button"
                    className={styles.tombol}
                    onClick={() => ubahMotor(item)}
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    className={`${styles.tombol} ${styles.tombolBahaya}`}
                    onClick={() => hapusMotor(item)}
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  const isiMotorMasuk = () => (
    <>
      <form className={styles.form} onSubmit={simpanMotor}>
        <div className={styles.formJudul}>
          {idDiubah ? `Ubah Motor ${idDiubah}` : "Tambah Motor Masuk"}
        </div>
        <div className={styles.formBaris}>
          <label className={styles.isian}>
            <span>No. Polisi</span>
            <input
              className={styles.kolomInput}
              value={form.nopol}
              onChange={(event) => ubahForm({ nopol: event.target.value })}
              placeholder="BK 1234 XYZ"
            />
          </label>
          <label className={styles.isian}>
            <span>Tipe Motor</span>
            <input
              className={styles.kolomInput}
              value={form.motor}
              onChange={(event) => ubahForm({ motor: event.target.value })}
              placeholder="Honda Vario 150"
            />
          </label>
          <label className={`${styles.isian} ${styles.isianLebar}`}>
            <span>Pekerjaan / Keluhan</span>
            <input
              className={styles.kolomInput}
              value={form.keluhan}
              onChange={(event) => ubahForm({ keluhan: event.target.value })}
              placeholder="Turun mesin, ganti piston"
            />
          </label>
          <label className={styles.isian}>
            <span>Mekanik</span>
            <select
              className={styles.kolomInput}
              value={form.mekanik}
              onChange={(event) => ubahForm({ mekanik: event.target.value })}
            >
              {namaMekanik.length === 0 ? (
                <option value="">Belum ada mekanik aktif</option>
              ) : (
                namaMekanik.map((nama) => (
                  <option key={nama} value={nama}>
                    {nama}
                  </option>
                ))
              )}
            </select>
          </label>
          <label className={styles.isian}>
            <span>Jasa Servis (Rp)</span>
            <input
              className={styles.kolomInput}
              type="number"
              min={0}
              value={form.estimasi}
              onChange={(event) => ubahForm({ estimasi: event.target.value })}
              placeholder="150000"
            />
          </label>
        </div>
        <div className={styles.formAksi}>
          <button type="submit" className={styles.tombolUtama}>
            {idDiubah ? "Simpan Perubahan" : "Tambah Motor"}
          </button>
          {idDiubah ? (
            <button type="button" className={styles.tombol} onClick={batalUbah}>
              Batal Ubah
            </button>
          ) : null}
        </div>
      </form>

      {bilahRingkasan()}
      {tabelMotor(
        antrian,
        "Belum ada motor yang menginap. Isi formulir di atas untuk mencatat motor pertama.",
      )}
      <p className={styles.catatan}>
        Motor menginap adalah pekerjaan besar seperti turun mesin. Biaya jasa
        servis menjadi hak mekanik yang mengerjakan, sedangkan harga sparepart
        tetap milik toko dan dicatat di Kasir saat pelanggan membayar.
      </p>
    </>
  );

  const isiMotorDiToko = () => (
    <>
      {bilahRingkasan()}
      {tabelMotor(
        diToko,
        "Tidak ada motor di toko. Semua pekerjaan sudah dinyatakan selesai.",
      )}
      <p className={styles.catatan}>
        Daftar ini sama dengan isi Notifikasi. Motor baru hilang dari sini
        setelah dinyatakan selesai dan keluar toko.
      </p>
    </>
  );

  const isiSelesaiKeluar = () => (
    <>
      <div className={styles.bilahAtas}>
        <span className={styles.ringkasan}>
          {`${selesai.length} motor sudah keluar - total jasa ${formatRupiah(jasaSelesaiTotal)}`}
        </span>
      </div>
      <div className={styles.bungkusTabel}>
        <table className={styles.tabel}>
          <thead>
            <tr>
              <th scope="col">No</th>
              <th scope="col">Kode</th>
              <th scope="col">No. Polisi</th>
              <th scope="col">Tipe Motor</th>
              <th scope="col">Pekerjaan</th>
              <th scope="col">Mekanik</th>
              <th scope="col">Tanggal Keluar</th>
              <th scope="col">Jam Keluar</th>
              <th scope="col">Jasa Servis</th>
            </tr>
          </thead>
          <tbody>
            {selesai.length === 0 ? (
              <tr>
                <td colSpan={9} className={styles.kosong}>
                  Belum ada motor yang selesai dan keluar toko.
                </td>
              </tr>
            ) : (
              selesai.map((item, indeks) => (
                <tr key={item.id}>
                  <td>{indeks + 1}</td>
                  <td className={styles.kode}>{item.id}</td>
                  <td>{item.nopol}</td>
                  <td>{item.motor || "-"}</td>
                  <td>{item.keluhan || "-"}</td>
                  <td>{item.mekanik || "-"}</td>
                  <td>{formatTanggalServis(item.selesaiPada ?? item.dibuatPada)}</td>
                  <td>{jamDariIso(item.selesaiPada ?? item.dibuatPada)}</td>
                  <td>{formatRupiah(item.estimasi)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className={styles.catatan}>
        Tanggal dan jam keluar dipakai sebagai tanggal pendapatan jasa mekanik
        pada rekap JASA MENGINAP.
      </p>
    </>
  );

  const isiJasaMenginap = () => (
    <>
      <div className={styles.bilahAtas}>
        <label className={styles.isian}>
          <span>Tanggal</span>
          <input
            className={styles.kolomInput}
            type="date"
            value={tanggalRekap}
            aria-label="Tanggal rekap jasa menginap"
            onChange={(event) => setTanggalRekap(event.target.value)}
          />
        </label>
        <span className={styles.ringkasan}>
          {`Jasa ${formatTanggalServis(tanggalRekap)}: ${formatRupiah(totalJasaMenginap(rekap))}`}
        </span>
      </div>
      <div className={styles.bungkusTabel}>
        <table className={styles.tabel}>
          <thead>
            <tr>
              <th scope="col">No</th>
              <th scope="col">Nama Mekanik</th>
              <th scope="col">Motor Selesai</th>
              <th scope="col">Total Jasa</th>
              <th scope="col">Potongan Lapak</th>
              <th scope="col">Pendapatan Jasa</th>
            </tr>
          </thead>
          <tbody>
            {rekap.map((baris, indeks) => (
              <tr key={baris.mekanik}>
                <td>{indeks + 1}</td>
                <td>{baris.mekanik}</td>
                <td>{baris.motorSelesai}</td>
                <td>{formatRupiah(baris.totalJasa)}</td>
                <td>{formatRupiah(baris.potongan)}</td>
                <td>{formatRupiah(baris.pendapatan)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5}>Jumlah total</td>
              <td>{formatRupiah(totalJasaMenginap(rekap))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className={styles.catatan}>
        {`Seluruh biaya jasa servis menginap menjadi milik mekanik (potongan lapak ${POTONGAN_LAPAK_PERSEN} persen, belum berlaku). Pilih tanggal untuk melihat hari lain; rekap ini terpisah dari pendapatan jasa nota Kasir.`}
      </p>
    </>
  );

  const isi = () => {
    if (activeSide === "MOTOR DI TOKO") return isiMotorDiToko();
    if (activeSide === "SELESAI & KELUAR") return isiSelesaiKeluar();
    if (activeSide === "JASA MENGINAP") return isiJasaMenginap();
    return isiMotorMasuk();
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
              className={`${shell.mainTab} ${tab.id === "servis" ? shell.mainTabActive : ""}`}
              aria-pressed={tab.id === "servis"}
              onClick={() => onSelectMain(tab.id)}
            >
              <Icon />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
      <div className={shell.workspace}>
        <aside className={shell.sidebar} aria-label="Menu Servis">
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
        <section className={shell.contentArea} aria-label="Konten Servis">
          <div className={shell.innerFrame}>
            <div className={styles.judulBagian}>{activeSide}</div>
            {isi()}
          </div>
        </section>
      </div>
    </div>
  );
}
