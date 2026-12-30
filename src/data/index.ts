/**
 * Pintu data: semua data template hanya diambil dari sini, bukan
 * disalin langsung di dalam komponen.
 */
export type { Barang } from "./inventaris";
export type { AbsensiMekanik, JadwalPembukuan } from "./pembukuan";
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
