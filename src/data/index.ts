/**
 * Pintu data: semua data template hanya diambil dari sini, bukan
 * disalin langsung di dalam komponen.
 */
export type { Barang } from "./inventaris";
export type { BarangBeranda, BerandaColumn } from "./beranda";
export type { DraftSelStok, KolomStok, StokField } from "./stock";
export type { KolomAreaKerjaSimpanan, SimpananStok } from "./stockStorage";
export type { AbsensiMekanik, JadwalPembukuan } from "./pembukuan";
export type { ArsipTransaksi, KategoriArsip } from "./arsip";
export type { HasilCekStok, HasilTambahKasir } from "./kasirStok";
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
export {
  absensiMekanikAwal,
  jadwalPembukuan,
  kolomJadwal,
  filterPekerjaanMekanik,
  formatTanggalPanjang,
  tanggalHariIni,
} from "./pembukuan";
export { arsipPenjualanContoh } from "./arsip";
export { cekStok, kurangiStok, petaStokBeranda } from "./kasirStok";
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
