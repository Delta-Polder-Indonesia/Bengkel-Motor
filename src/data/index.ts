/**
 * Pintu data: semua data template hanya diambil dari sini, bukan
 * disalin langsung di dalam komponen.
 */
export type { Barang } from "./inventaris";
export type { BarangBeranda, BerandaColumn } from "./beranda";
export type { AbsensiMekanik, JadwalPembukuan } from "./pembukuan";
export type { ArsipTransaksi, KategoriArsip } from "./arsip";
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
export { masterBarang, petakanStockKeBeranda } from "./beranda";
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
