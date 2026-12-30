/** Data dan tipe khusus arsip penjualan; dipisah dari data Tabelbase existing. */
export type KategoriArsip = "Servis" | "Oli" | "Sparepart" | "Ban";

export interface ArsipTransaksi {
  id: string;
  date: string;
  time: string;
  motor: string;
  category: KategoriArsip;
  item: string;
  qty: number;
  mechanic: string;
  total: number;
}

/** Data contoh persis dari arsip penjualan pada referensi HTML. */
export const arsipPenjualanContoh: ArsipTransaksi[] = [
  { id: "INV-261230-01", date: "2026-12-30", time: "08:45", motor: "BK 5821 XAB - Yamaha NMAX", category: "Servis", item: "Servis CVT + Ganti V-Belt Original", qty: 1, mechanic: "Rizky", total: 285000 },
  { id: "INV-261230-02", date: "2026-12-30", time: "10:15", motor: "BK 3190 PQR - Honda Beat FI", category: "Oli", item: "Oli MPX2 0.8L + Oli Gardan", qty: 1, mechanic: "Andi", total: 78000 },
  { id: "INV-261230-03", date: "2026-12-30", time: "13:40", motor: "BK 6012 LMN - Honda PCX 160", category: "Ban", item: "Ban Tubeless Pirelli 110/70-14", qty: 1, mechanic: "Dedi", total: 465000 },
  { id: "INV-261229-01", date: "2026-12-29", time: "09:20", motor: "BK 2241 GHI - Yamaha Aerox", category: "Sparepart", item: "Kampas Rem Depan + Aki Yuasa", qty: 2, mechanic: "Andi", total: 340000 },
  { id: "INV-261229-02", date: "2026-12-29", time: "14:10", motor: "BK 4910 DEF - Honda Supra X", category: "Servis", item: "Tune Up Karburator + Busi NGK", qty: 1, mechanic: "Rizky", total: 95000 },
  { id: "INV-261228-01", date: "2026-12-28", time: "11:05", motor: "BK 5109 JKL - Kawasaki KLX 150", category: "Oli", item: "Oli Motul 5100 1L + Filter Oli", qty: 1, mechanic: "Dedi", total: 185000 },
  { id: "INV-261225-01", date: "2026-12-25", time: "15:30", motor: "BK 3882 STU - Honda Vario 125", category: "Sparepart", item: "Roller Set + Rumah Roller", qty: 1, mechanic: "Andi", total: 215000 },
  { id: "INV-261220-01", date: "2026-12-20", time: "10:50", motor: "BK 6721 VWX - Yamaha Mio M3", category: "Ban", item: "Ban Dalam + Ban Luar IRC 80/90", qty: 1, mechanic: "Rizky", total: 245000 },
  { id: "INV-261215-01", date: "2026-12-15", time: "16:15", motor: "BK 4102 YZA - Honda CBR150R", category: "Servis", item: "Servis Injeksi + Ganti Rantai Set", qty: 1, mechanic: "Dedi", total: 490000 },
  { id: "INV-261210-01", date: "2026-12-10", time: "09:00", motor: "BK 2918 BCD - Suzuki Satria FU", category: "Oli", item: "Oli Ecstar R9000 1.3L", qty: 1, mechanic: "Andi", total: 145000 },
  { id: "INV-261118-01", date: "2026-11-18", time: "11:20", motor: "BK 5512 EFG - Honda Scoopy", category: "Servis", item: "Paket Servis Lengkap + Ban Depan", qty: 1, mechanic: "Andi", total: 1850000 },
  { id: "INV-261014-01", date: "2026-10-14", time: "14:00", motor: "BK 4421 HIJ - Yamaha Lexi", category: "Sparepart", item: "Bore Up Kit + Paket Tune Up", qty: 1, mechanic: "Dedi", total: 2150000 },
  { id: "INV-260922-01", date: "2026-09-22", time: "10:30", motor: "BK 3091 KLM - Honda CRF150L", category: "Ban", item: "Set Ban Tahu Dual Purpose", qty: 2, mechanic: "Rizky", total: 1620000 },
  { id: "INV-260817-01", date: "2026-08-17", time: "13:15", motor: "BK 6190 NOP - Yamaha XMAX 250", category: "Servis", item: "Servis Besar 20.000 KM", qty: 1, mechanic: "Dedi", total: 2450000 },
  { id: "INV-260711-01", date: "2026-07-11", time: "09:45", motor: "BK 2871 QRS - Honda ADV 160", category: "Sparepart", item: "Shockbreaker Belakang Tabung", qty: 1, mechanic: "Andi", total: 1950000 },
  { id: "INV-260619-01", date: "2026-06-19", time: "15:10", motor: "BK 5019 TUV - Yamaha R15 V4", category: "Servis", item: "Overhaul Mesin + Kampas Kopling", qty: 1, mechanic: "Dedi", total: 2780000 },
  { id: "INV-260524-01", date: "2026-05-24", time: "12:00", motor: "BK 3741 WXY - Honda Beat Street", category: "Oli", item: "Stok Paket Ganti Oli & Servis", qty: 5, mechanic: "Rizky", total: 1480000 },
  { id: "INV-260412-01", date: "2026-04-12", time: "10:05", motor: "BK 4820 ZAB - Yamaha Fazzio", category: "Servis", item: "Servis Mudik Lebaran + Ban Set", qty: 1, mechanic: "Andi", total: 3100000 },
  { id: "INV-260315-01", date: "2026-03-15", time: "14:40", motor: "BK 6311 CDE - Honda Vario 160", category: "Sparepart", item: "Piringan Cakram + Kaliper", qty: 1, mechanic: "Rizky", total: 1720000 },
  { id: "INV-260208-01", date: "2026-02-08", time: "11:30", motor: "BK 2190 FGH - Yamaha Vixion", category: "Servis", item: "Ganti Gir Set + Servis Injeksi", qty: 1, mechanic: "Dedi", total: 1390000 },
  { id: "INV-260120-01", date: "2026-01-20", time: "09:50", motor: "BK 5901 IJK - Honda Genio", category: "Ban", item: "Ban Tubeless Depan Belakang", qty: 2, mechanic: "Andi", total: 1580000 },
  { id: "INV-251215-01", date: "2025-12-15", time: "10:00", motor: "BK 1122 AAA - Honda Vario", category: "Servis", item: "Servis Akhir Tahun", qty: 1, mechanic: "Andi", total: 2200000 },
  { id: "INV-250810-01", date: "2025-08-10", time: "11:00", motor: "BK 3344 BBB - Yamaha NMAX", category: "Sparepart", item: "Upgrade CVT Full", qty: 1, mechanic: "Dedi", total: 1900000 },
  { id: "INV-250405-01", date: "2025-04-05", time: "14:20", motor: "BK 5566 CCC - Honda PCX", category: "Servis", item: "Servis Mudik", qty: 1, mechanic: "Rizky", total: 2650000 },
];
