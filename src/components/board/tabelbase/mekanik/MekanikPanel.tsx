import { useMemo, useState, type FormEvent } from "react";
import {
  formatRupiah,
  hapusAbsensi,
  catatAbsensi,
  idMekanikBerikutnya,
  labelTarif,
  mekanikAktif,
  rekapPendapatanJasa,
  ringkasanAbsensi,
  SHIFT_KERJA,
  spesialisasiMekanikForm,
  STATUS_KEHADIRAN,
  tanggalHariIni,
  totalPendapatanJasa,
  type AbsensiShift,
  type MekanikBengkel,
  type NotaKasir,
  type ShiftKerja,
  type StatusKehadiran,
  type StatusMekanik,
  type TabelbaseMenuConfig,
  type TabelbaseTabId,
  type TarifKomisi,
} from "../../../../data";
import { MAIN_TABS } from "../tabelbase.tabs";
import shell from "../TabelbaseWorkspace.module.css";
import styles from "./MekanikPanel.module.css";

interface FormMekanik {
  nama: string;
  spesialisasi: string;
  telepon: string;
  status: StatusMekanik;
  jenisKomisi: TarifKomisi["jenis"];
  nilaiKomisi: string;
}

const FORM_KOSONG: FormMekanik = {
  nama: "",
  spesialisasi: spesialisasiMekanikForm[0],
  telepon: "",
  status: "Aktif",
  jenisKomisi: "persen",
  nilaiKomisi: "10",
};

interface MekanikPanelProps {
  /** Daftar mekanik dari App; satu sumber dengan dropdown Kasir. */
  daftar: MekanikBengkel[];
  absensi: AbsensiShift[];
  /** Riwayat nota lunas Kasir, dipakai menghitung komisi servis. */
  nota: NotaKasir[];
  activeSide: string;
  config: TabelbaseMenuConfig;
  onSelectMain: (id: TabelbaseTabId) => void;
  onSelectSide: (item: string) => void;
  /** Menyimpan daftar mekanik dan absensi ke memori browser lewat App. */
  onSimpan: (mekanik: MekanikBengkel[], absensi: AbsensiShift[]) => void;
  onToast: (pesan: string) => void;
}

/**
 * Tab Mekanik: data mekanik, absensi dan shift harian, rekap pendapatan jasa
 * (seluruh jasa milik mekanik), serta ringkasan spesialisasi. Panel ini tidak menulis ke riwayat nota,
 * stok, kas masuk, maupun arsip penjualan.
 */
export function MekanikPanel({
  daftar,
  absensi,
  nota,
  activeSide,
  config,
  onSelectMain,
  onSelectSide,
  onSimpan,
  onToast,
}: MekanikPanelProps) {
  const [form, setForm] = useState<FormMekanik>(FORM_KOSONG);
  const [idDiubah, setIdDiubah] = useState<string | null>(null);
  const [tanggalAbsensi, setTanggalAbsensi] = useState(() => tanggalHariIni());
  const [drafShift, setDrafShift] = useState<Record<string, ShiftKerja>>({});
  const [drafKehadiran, setDrafKehadiran] = useState<
    Record<string, StatusKehadiran>
  >({});
  const [tanggalKomisi, setTanggalKomisi] = useState("");

  const aktif = useMemo(() => mekanikAktif(daftar), [daftar]);
  const ringkasan = useMemo(
    () => ringkasanAbsensi(absensi, tanggalAbsensi, daftar),
    [absensi, daftar, tanggalAbsensi],
  );
  const rekap = useMemo(
    () => rekapPendapatanJasa(daftar, nota, tanggalKomisi || undefined),
    [daftar, nota, tanggalKomisi],
  );
  const pendapatanTotal = totalPendapatanJasa(rekap);
  const spesialisasi = useMemo(
    () => [...new Set(daftar.map((item) => item.spesialisasi || "-"))],
    [daftar],
  );

  const ubahForm = (patch: Partial<FormMekanik>) =>
    setForm((lama) => ({ ...lama, ...patch }));

  const batalUbah = () => {
    setForm(FORM_KOSONG);
    setIdDiubah(null);
  };

  const simpanMekanik = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nama = form.nama.trim();
    if (!nama) {
      onToast("Nama mekanik belum diisi.");
      return;
    }
    const nilai = Number.parseInt(form.nilaiKomisi, 10);
    const tarif: TarifKomisi = {
      jenis: form.jenisKomisi,
      nilai: Number.isFinite(nilai) && nilai >= 0 ? nilai : 0,
    };
    if (idDiubah) {
      const baru = daftar.map((item) =>
        item.id === idDiubah
          ? {
              ...item,
              nama,
              spesialisasi: form.spesialisasi,
              telepon: form.telepon.trim(),
              status: form.status,
              tarif,
            }
          : item,
      );
      onSimpan(baru, absensi);
      onToast(`Data mekanik ${nama} diperbarui.`);
    } else {
      const baru: MekanikBengkel = {
        id: idMekanikBerikutnya(daftar),
        nama,
        spesialisasi: form.spesialisasi,
        telepon: form.telepon.trim(),
        status: form.status,
        tarif,
      };
      onSimpan([...daftar, baru], absensi);
      onToast(`${nama} ditambahkan sebagai mekanik ${baru.id}.`);
    }
    batalUbah();
  };

  const ubahMekanik = (item: MekanikBengkel) => {
    setForm({
      nama: item.nama,
      spesialisasi: item.spesialisasi || spesialisasiMekanikForm[0],
      telepon: item.telepon,
      status: item.status,
      jenisKomisi: item.tarif.jenis,
      nilaiKomisi: String(item.tarif.nilai),
    });
    setIdDiubah(item.id);
  };

  const gantiStatus = (item: MekanikBengkel) => {
    const statusBaru: StatusMekanik = item.status === "Aktif" ? "Cuti" : "Aktif";
    onSimpan(
      daftar.map((baris) =>
        baris.id === item.id ? { ...baris, status: statusBaru } : baris,
      ),
      absensi,
    );
    onToast(
      statusBaru === "Aktif"
        ? `${item.nama} kembali aktif dan muncul di Kasir.`
        : `${item.nama} berstatus cuti dan tidak muncul di Kasir.`,
    );
  };

  const hapusMekanik = (item: MekanikBengkel) => {
    if (nota.some((baris) => baris.mekanik === item.nama)) {
      onToast(
        `${item.nama} punya riwayat nota. Ubah status menjadi Cuti agar komisi lama tetap terbaca.`,
      );
      return;
    }
    onSimpan(
      daftar.filter((baris) => baris.id !== item.id),
      absensi.filter((baris) => baris.mekanikId !== item.id),
    );
    if (idDiubah === item.id) batalUbah();
    onToast(`${item.nama} dihapus dari daftar mekanik.`);
  };

  const simpanAbsensi = (
    mekanikId: string,
    shift: ShiftKerja,
    status: StatusKehadiran,
  ) => {
    const baru = catatAbsensi(absensi, {
      tanggal: tanggalAbsensi,
      mekanikId,
      shift,
      status,
    });
    onSimpan(daftar, baru);
    onToast(
      `Absensi ${tanggalAbsensi} dicatat: ${status}, shift ${shift.toLowerCase()}.`,
    );
  };

  const buangAbsensi = (mekanikId: string, nama: string) => {
    onSimpan(
      daftar,
      hapusAbsensi(absensi, tanggalAbsensi, mekanikId),
    );
    onToast(`Absensi ${nama} pada ${tanggalAbsensi} dihapus.`);
  };

  const isiDataMekanik = () => (
    <>
      <form className={styles.form} onSubmit={simpanMekanik}>
        <div className={styles.formJudul}>
          {idDiubah ? `Ubah Mekanik ${idDiubah}` : "Tambah Mekanik Baru"}
        </div>
        <div className={styles.formBaris}>
          <label className={styles.isian}>
            <span>Nama Mekanik</span>
            <input
              className={styles.kolomInput}
              value={form.nama}
              onChange={(event) => ubahForm({ nama: event.target.value })}
              placeholder="Nama lengkap"
            />
          </label>
          <label className={styles.isian}>
            <span>Spesialisasi</span>
            <select
              className={styles.kolomInput}
              value={form.spesialisasi}
              onChange={(event) =>
                ubahForm({ spesialisasi: event.target.value })
              }
            >
              {spesialisasiMekanikForm.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.isian}>
            <span>No. HP</span>
            <input
              className={styles.kolomInput}
              value={form.telepon}
              onChange={(event) => ubahForm({ telepon: event.target.value })}
              placeholder="08xx-xxxx-xxxx"
            />
          </label>
          <label className={styles.isian}>
            <span>Status</span>
            <select
              className={styles.kolomInput}
              value={form.status}
              onChange={(event) =>
                ubahForm({ status: event.target.value as StatusMekanik })
              }
            >
              <option value="Aktif">Aktif</option>
              <option value="Cuti">Cuti</option>
            </select>
          </label>
          <label className={styles.isian}>
            <span>Jenis Komisi</span>
            <select
              className={styles.kolomInput}
              value={form.jenisKomisi}
              onChange={(event) =>
                ubahForm({
                  jenisKomisi: event.target.value as TarifKomisi["jenis"],
                  nilaiKomisi: event.target.value === "nominal" ? "5000" : "10",
                })
              }
            >
              <option value="persen">Persen Jasa</option>
              <option value="nominal">Nominal Tetap</option>
            </select>
          </label>
          <label className={styles.isian}>
            <span>
              {form.jenisKomisi === "nominal" ? "Nominal (Rp)" : "Persen (%)"}
            </span>
            <input
              className={styles.kolomInput}
              type="number"
              min={0}
              value={form.nilaiKomisi}
              onChange={(event) =>
                ubahForm({ nilaiKomisi: event.target.value })
              }
            />
          </label>
        </div>
        <div className={styles.formAksi}>
          <button type="submit" className={styles.tombolUtama}>
            {idDiubah ? "Simpan Perubahan" : "Tambah Mekanik"}
          </button>
          {idDiubah ? (
            <button type="button" className={styles.tombol} onClick={batalUbah}>
              Batal Ubah
            </button>
          ) : null}
        </div>
      </form>

      <div className={styles.bungkusTabel}>
        <table className={styles.tabel}>
          <thead>
            <tr>
              <th scope="col">No</th>
              <th scope="col">Kode</th>
              <th scope="col">Nama Mekanik</th>
              <th scope="col">Spesialisasi</th>
              <th scope="col">No. HP</th>
              <th scope="col">Status</th>
              <th scope="col">Tarif Komisi</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {daftar.length === 0 ? (
              <tr>
                <td colSpan={8} className={styles.kosong}>
                  Belum ada mekanik. Isi formulir di atas untuk menambah.
                </td>
              </tr>
            ) : (
              daftar.map((item, indeks) => (
                <tr key={item.id}>
                  <td>{indeks + 1}</td>
                  <td className={styles.kode}>{item.id}</td>
                  <td>{item.nama}</td>
                  <td>{item.spesialisasi || "-"}</td>
                  <td>{item.telepon || "-"}</td>
                  <td>
                    <span
                      className={
                        item.status === "Aktif"
                          ? `${styles.lencana} ${styles.lencanaAktif}`
                          : `${styles.lencana} ${styles.lencanaCuti}`
                      }
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>{labelTarif(item.tarif)}</td>
                  <td className={styles.selAksi}>
                    <button
                      type="button"
                      className={styles.tombol}
                      onClick={() => ubahMekanik(item)}
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      className={styles.tombol}
                      onClick={() => gantiStatus(item)}
                    >
                      {item.status === "Aktif" ? "Cutikan" : "Aktifkan"}
                    </button>
                    <button
                      type="button"
                      className={`${styles.tombol} ${styles.tombolBahaya}`}
                      onClick={() => hapusMekanik(item)}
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
    </>
  );

  const isiAbsensi = () => (
    <>
      <div className={styles.bilahAtas}>
        <label className={styles.isian}>
          <span>Tanggal Absensi</span>
          <input
            type="date"
            className={styles.kolomInput}
            value={tanggalAbsensi}
            onChange={(event) => setTanggalAbsensi(event.target.value)}
          />
        </label>
        <button
          type="button"
          className={styles.tombol}
          onClick={() => setTanggalAbsensi(tanggalHariIni())}
        >
          Hari Ini
        </button>
        <span className={styles.ringkasan}>
          {`Hadir: ${ringkasan.hadir} - Izin: ${ringkasan.izin} - Belum tercatat: ${ringkasan.belumTercatat}`}
        </span>
      </div>

      <div className={styles.bungkusTabel}>
        <table className={styles.tabel}>
          <thead>
            <tr>
              <th scope="col">No</th>
              <th scope="col">Kode</th>
              <th scope="col">Nama Mekanik</th>
              <th scope="col">Shift</th>
              <th scope="col">Kehadiran</th>
              <th scope="col">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {aktif.length === 0 ? (
              <tr>
                <td colSpan={6} className={styles.kosong}>
                  Belum ada mekanik aktif. Tambahkan mekanik di bagian Data
                  Mekanik.
                </td>
              </tr>
            ) : (
              aktif.map((item, indeks) => {
                const baris = absensi.find(
                  (catatan) =>
                    catatan.tanggal === tanggalAbsensi &&
                    catatan.mekanikId === item.id,
                );
                return (
                  <tr key={item.id}>
                    <td>{indeks + 1}</td>
                    <td className={styles.kode}>{item.id}</td>
                    <td>{item.nama}</td>
                    <td>
                      <select
                        className={styles.kolomInput}
                        aria-label={`Shift ${item.nama}`}
                        value={baris?.shift ?? drafShift[item.id] ?? "Pagi"}
                        onChange={(event) => {
                          const shift = event.target.value as ShiftKerja;
                          if (baris) {
                            simpanAbsensi(item.id, shift, baris.status);
                            return;
                          }
                          setDrafShift((lama) => ({ ...lama, [item.id]: shift }));
                        }}
                      >
                        {SHIFT_KERJA.map((shift) => (
                          <option key={shift} value={shift}>
                            {shift}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {baris ? (
                        <select
                          className={styles.kolomInput}
                          aria-label={`Kehadiran ${item.nama}`}
                          value={baris.status}
                          onChange={(event) =>
                            simpanAbsensi(
                              item.id,
                              baris.shift,
                              event.target.value as StatusKehadiran,
                            )
                          }
                        >
                          {STATUS_KEHADIRAN.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          className={styles.kolomInput}
                          aria-label={`Rencana kehadiran ${item.nama}`}
                          value={drafKehadiran[item.id] ?? "Hadir"}
                          onChange={(event) =>
                            setDrafKehadiran((lama) => ({
                              ...lama,
                              [item.id]: event.target.value as StatusKehadiran,
                            }))
                          }
                        >
                          {STATUS_KEHADIRAN.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className={styles.selAksi}>
                      {baris ? (
                        <button
                          type="button"
                          className={`${styles.tombol} ${styles.tombolBahaya}`}
                          onClick={() => buangAbsensi(item.id, item.nama)}
                        >
                          Hapus
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.tombolUtama}
                          onClick={() =>
                            simpanAbsensi(
                              item.id,
                              drafShift[item.id] ?? "Pagi",
                              drafKehadiran[item.id] ?? "Hadir",
                            )
                          }
                        >
                          Catat
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );

  const isiPendapatanJasa = () => (
    <>
      <div className={styles.bilahAtas}>
        <label className={styles.isian}>
          <span>Tanggal Servis</span>
          <input
            type="date"
            className={styles.kolomInput}
            value={tanggalKomisi}
            onChange={(event) => setTanggalKomisi(event.target.value)}
          />
        </label>
        <button
          type="button"
          className={styles.tombol}
          onClick={() => setTanggalKomisi("")}
        >
          Semua Tanggal
        </button>
        <span className={styles.ringkasan}>
          {`Total pendapatan jasa: ${formatRupiah(pendapatanTotal)} dari ${rekap.reduce(
            (jumlah, baris) => jumlah + baris.jumlahNota,
            0,
          )} nota servis`}
        </span>
      </div>

      <div className={styles.bungkusTabel}>
        <table className={styles.tabel}>
          <thead>
            <tr>
              <th scope="col">No</th>
              <th scope="col">Nama Mekanik</th>
              <th scope="col">Status</th>
              <th scope="col">Tarif</th>
              <th scope="col">Nota Servis</th>
              <th scope="col">Total Jasa</th>
              <th scope="col">Pendapatan Jasa</th>
            </tr>
          </thead>
          <tbody>
            {rekap.length === 0 ? (
              <tr>
                <td colSpan={7} className={styles.kosong}>
                  Belum ada mekanik untuk dihitung pendapatan jasanya.
                </td>
              </tr>
            ) : (
              rekap.map((baris, indeks) => (
                <tr key={baris.mekanikId}>
                  <td>{indeks + 1}</td>
                  <td>{baris.nama}</td>
                  <td>{baris.status}</td>
                  <td>{labelTarif(baris.tarif)}</td>
                  <td>{baris.jumlahNota}</td>
                  <td>{formatRupiah(baris.totalJasa)}</td>
                  <td className={styles.nominal}>
                    {formatRupiah(baris.pendapatan)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className={styles.catatan}>
        Seluruh biaya jasa servis dari nota LUNAS menjadi pendapatan mekanik
        yang mengerjakannya; nilai barang tetap milik toko. Potongan lapak
        belum berlaku. Perhitungan ini hanya membaca, jadi total nota, kas
        masuk Pembukuan, dan Arsip penjualan tidak berubah.
      </p>
    </>
  );

  const isiSpesialisasi = () => (
    <div className={styles.bungkusTabel}>
      <table className={styles.tabel}>
        <thead>
          <tr>
            <th scope="col">No</th>
            <th scope="col">Spesialisasi</th>
            <th scope="col">Jumlah Mekanik</th>
            <th scope="col">Aktif</th>
            <th scope="col">Cuti</th>
          </tr>
        </thead>
        <tbody>
          {spesialisasi.length === 0 ? (
            <tr>
              <td colSpan={5} className={styles.kosong}>
                Belum ada data spesialisasi.
              </td>
            </tr>
          ) : (
            spesialisasi.map((nama, indeks) => {
              const anggota = daftar.filter(
                (item) => (item.spesialisasi || "-") === nama,
              );
              return (
                <tr key={nama}>
                  <td>{indeks + 1}</td>
                  <td>{nama}</td>
                  <td>{anggota.length}</td>
                  <td>
                    {anggota.filter((item) => item.status === "Aktif").length}
                  </td>
                  <td>
                    {anggota.filter((item) => item.status === "Cuti").length}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );

  const isi = () => {
    if (activeSide === "ABSENSI & SHIFT") return isiAbsensi();
    if (activeSide === "PENDAPATAN JASA") return isiPendapatanJasa();
    if (activeSide === "SPESIALISASI") return isiSpesialisasi();
    return isiDataMekanik();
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
              className={`${shell.mainTab} ${tab.id === "mekanik" ? shell.mainTabActive : ""}`}
              aria-pressed={tab.id === "mekanik"}
              onClick={() => onSelectMain(tab.id)}
            >
              <Icon />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
      <div className={shell.workspace}>
        <aside className={shell.sidebar} aria-label="Menu Mekanik">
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
        <section className={shell.contentArea} aria-label="Konten Mekanik">
          <div className={shell.innerFrame}>
            <div className={styles.judulBagian}>{activeSide}</div>
            {isi()}
          </div>
        </section>
      </div>
    </div>
  );
}
