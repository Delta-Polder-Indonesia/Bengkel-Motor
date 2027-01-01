/**
 * Pintu data: semua data template hanya diambil dari sini, bukan
 * disalin langsung di dalam komponen.
 */
export type { Barang } from "./inventaris";
export type { BarangBeranda, BerandaColumn } from "./beranda";
export type { DraftSelStok, KolomStok, StokField } from "./stock";
export type { KolomAreaKerjaSimpanan, SimpananStok } from "./stockStorage";
export type { ArsipTransaksi, KategoriArsip } from "./arsip";
export type { HasilCekStok, HasilTambahKasir } from "./kasirStok";
export type {
  DataBayarKasir,
  ItemNota,
  NotaKasir,
} from "./notaKasir";
export type { SimpananTransaksi } from "./notaStorage";
export type {
  KasMasuk,
  KategoriKasMasuk,
  RingkasanKasMasuk,
} from "./kasirPembukuan";
export type { SimpananPembukuan } from "./pembukuanStorage";
export type {
  AbsensiShift,
  JenisKomisi,
  MekanikBengkel,
  RekapPendapatanJasa,
  RingkasanAbsensi,
  ShiftKerja,
  StatusKehadiran,
  StatusMekanik,
  TarifKomisi,
} from "./mekanik";
export type { SimpananMekanik } from "./mekanikStorage";
export type {
  AntrianServis,
  JasaMenginapMekanik,
  KirimanServisKasir,
  RingkasanServis,
  StatusServis,
} from "./servis";
export type { SimpananServis } from "./servisStorage";
export type {
  PengaturanSistem,
  ProfilBengkel,
  UkuranKertas,
} from "./sistem";
export type { SimpananSistem } from "./sistemStorage";
export type {
  BarisLaporan,
} from "./laporan";
export type {
  AksiKasir,
  BarisKasir,
  IdAksiKasir,
  ItemKasir,
  KolomTransaksiKasir,
  TombolKeypadKasir,
} from "./kasir";
export type {
  Mekanik,
  MekanikPit,
  MenuFilter,
  Part,
  PartOrder,
  ServiceItem,
  TabelbaseMenuConfig,
  TabelbaseTabId,
} from "./tabelbase";
export {
  KOLOM_BERANDA_AWAL,
  kolomBeranda,
  petakanStockKeBeranda,
} from "./beranda";
export {
  bacaSimpananStok,
  hapusSimpananStok,
  KUNCI_SIMPANAN_STOK,
  tulisSimpananStok,
} from "./stockStorage";
export {
  JUDUL_AREA_KERJA,
  KOLOM_AREA_KERJA,
  SKEMA_STOK,
  indeksAreaKerja,
  nilaiStok,
} from "./stock";
export {
  barangContoh,
  formatRupiah,
  formatTanggal,
  kategoriBarang,
  labelKategori,
  merekBarang,
} from "./inventaris";
export { formatTanggalPanjang, tanggalHariIni } from "./pembukuan";
export type { DemoBarisServis } from "./demoPembukuan";
export {
  absensiTampilanPembukuan,
  barisDemoPembukuan,
  DEMO_KEHADIRAN_PEMBUKUAN,
  DEMO_SERVIS_PEMBUKUAN,
} from "./demoPembukuan";
export type {
  BarisServisMekanik,
  KehadiranRingkas,
  TabelServisMekanik,
} from "./servisMekanik";
export {
  barisServisDariNota,
  KOLOM_SERVIS_MEKANIK,
  kehadiranHariIni,
  mekanikHadirHariIni,
  mekanikIdDariNama,
  namaMekanikHadir,
  sparepartDariNota,
  susunTabelServis,
  tabelServisPerMekanik,
} from "./servisMekanik";
export { arsipPenjualanContoh } from "./arsip";
export { cekStok, kurangiStok, petaStokBeranda } from "./kasirStok";
export {
  buatNota,
  formatNomorNota,
  jamLokal,
  nomorBerikutnya,
  notaPadaTanggal,
  PREFIKS_NOTA,
  ringkasanHarian,
  STATUS_NOTA_LUNAS,
  tambahNota,
  tanggalLokal,
  tanggalNota,
  urutanBerikutnya,
  urutanNomorNota,
} from "./notaKasir";
export {
  arsipDariNota,
  gabungArsip,
  gabungKasMasuk,
  idKasMasuk,
  kasMasukDariNota,
  ringkasanKasMasuk,
} from "./kasirPembukuan";
export {
  absensiPadaTanggal,
  catatAbsensi,
  hapusAbsensi,
  idAbsensi,
  idMekanikBerikutnya,
  labelTarif,
  mekanikAktif,
  mekanikAwal,
  namaMekanikAktif,
  rekapPendapatanJasa,
  ringkasanAbsensi,
  SHIFT_KERJA,
  STATUS_KEHADIRAN,
  TARIF_BAWAAN,
  totalPendapatanJasa,
} from "./mekanik";
export {
  barisKepalaNota,
  labelUkuranKertas,
  lebarKertas,
  namaProfil,
  PENGATURAN_AWAL,
  UKURAN_KERTAS,
} from "./sistem";
export {
  bacaSimpananSistem,
  hapusSimpananSistem,
  KUNCI_SIMPANAN_SISTEM,
  tulisSimpananSistem,
} from "./sistemStorage";
export type { BarisPenjualanBarang, RekapBarangHarian } from "./laporan";
export {
  barisPenjualanBarang,
  namaBerkasPenjualanBarang,
  rekapBarangHarian,
  teksCsvPenjualanBarang,
} from "./laporan";
export {
  bulanDariTanggal,
  bulanTersedia,
  namaBerkasLaporan,
  notaPadaHari,
  rekapBulanan,
  rekapHarian,
  tanggalAwalLaporan,
  teksCsvLaporan,
  totalBarisLaporan,
} from "./laporan";
export {
  idAntrianBerikutnya,
  formatTanggalServis,
  jamDariIso,
  jumlahMotorDiToko,
  kirimanDariAntrian,
  labelAksiStatus,
  lamaMenginapHari,
  motorDiToko,
  pilihanMekanikServis,
  POTONGAN_LAPAK_PERSEN,
  rekapJasaMenginap,
  ringkasanServis,
  selesaikanAntrian,
  STATUS_SERVIS,
  statusBerikutnya,
  tandaiDikirim,
  tanggalDariIso,
  totalJasaMenginap,
  ubahStatusAntrian,
  urutanStatus,
} from "./servis";
export {
  bacaSimpananServis,
  hapusSimpananServis,
  KUNCI_SIMPANAN_SERVIS,
  tulisSimpananServis,
} from "./servisStorage";
export {
  bacaSimpananMekanik,
  hapusSimpananMekanik,
  KUNCI_SIMPANAN_MEKANIK,
  tulisSimpananMekanik,
} from "./mekanikStorage";
export {
  bacaSimpananPembukuan,
  hapusSimpananPembukuan,
  KUNCI_SIMPANAN_PEMBUKUAN,
  tulisSimpananPembukuan,
} from "./pembukuanStorage";
export {
  bacaSimpananTransaksi,
  hapusSimpananTransaksi,
  KUNCI_SIMPANAN_TRANSAKSI,
  tulisSimpananTransaksi,
} from "./notaStorage";
export {
  aksiKasir,
  IDENTITAS_NOTA,
  itemKasirDariBeranda,
  kolomTransaksiKasir,
  TANPA_SERVIS,
  tombolKeypadKasir,
} from "./kasir";
export {
  kategoriPartForm,
  spesialisasiMekanikForm,
  mekanikMasterContoh,
  mekanikPitContoh,
  menuConfig,
  partMasterContoh,
  partOrderContoh,
  serviceHistoryContoh,
  serviceQueueContoh,
} from "./tabelbase";

// Lapisan API dan repositori Tahap 9A. Bawaannya mode lokal, sehingga
// perilaku Tahap 1-8 tidak berubah sampai satu domain dipindah pada 9D.
export type {
  KlienApi,
  KlienSesi,
  KodeGalatApi,
  PenggunaApi,
  PeranPengguna,
  PilihanPermintaan,
  ResponsGalat,
  RingkasanImporApi,
  StatusSesiApi,
} from "./api";
export { buatKlienSesi } from "./api";
export {
  alamatApiAwal,
  BATAS_WAKTU_MS,
  buatKlienApi,
  JALUR_API_BAWAAN,
  kesalahanApi,
  KesalahanApi,
  kodeDariStatus,
} from "./api";
export type {
  BarisBayarServer,
  HasilBayarServer,
  IsiStok,
  ModeData,
  NamaDomain,
  RepositoriBengkel,
  RepositoriMekanik,
  RepositoriPembukuan,
  RepositoriServis,
  RepositoriSistem,
  PermintaanBayarServer,
  RepositoriStok,
  RepositoriTransaksi,
} from "./repositori";
export {
  bacaModeData,
  buatRepositori,
  buatRepositoriHttp,
  buatRepositoriLokal,
  KesalahanRepositori,
  MODE_DATA_BAWAAN,
  modeDataAktif,
  repositoriAktif,
} from "./repositori";

// Lapisan penulisan Tahap 9D/9E: satu tempat memilih localStorage atau API.
export type { HasilPenulisan, SnapshotServer } from "./penulisan";
export {
  bersihkanSimpananLokal,
  MODE_DATA_AKTIF,
  muatSnapshotServer,
  penulisan,
  pesanGalat,
} from "./penulisan";
